---
name: verify-remote-ssh
description: Verify Remote SSH for OpenChamber in its built panel, local service, and disposable OpenSSH server. Use when checking a change to saved servers, connection tests, terminal, files, editing, transfers, jump hosts, or the phone layout before calling it done.
---

# Verify Remote SSH for OpenChamber

Remote SSH is an OpenChamber extension with a React panel in a sandboxed iframe and a local Node service. This skill drives the built panel in Playwright, the built service under Node, and a disposable OpenSSH container started by the existing test harness.

The harness is a stand-in for the OpenChamber host. It serves the real built panel and forwards its service calls to the real built service. The host supplies theme, directory, clipboard, toasts and service proxy. The public surface is the panel, with a desktop panel viewport and a phone viewport; the test suite also serves `/framed` for the sandboxed phone shell. The service HTTP API is not a user surface and must not replace the UI path in a proof.

## Launch

Run from the repository root:

```bash
.agents/skills/verify-remote-ssh/control start
```

Prerequisites are `bun install` (once), Docker, `node`, `ssh-keygen`, `ssh-agent`, `ssh-add`, and Playwright Chromium (`bunx playwright install chromium`). `start` runs `bun run build`, starts `tests/harness/server.ts` on `http://127.0.0.1:4189`, and starts a Playwright browser host.

Ready means the command printed `Started verification instance at http://127.0.0.1:4189` and the doctor passes. The panel opens at `/` with an empty server list (`@servers-empty`). The harness starts with a fresh data folder, a fresh service `HOME`, a fake `secret-tool` keyring, a fresh SSH key pair, and a fresh OpenSSH container. The fixture users are `deploy` (key), `admin` (password `correct horse`), and `fisher` (fish shell, key). The remote workspace includes `/srv/files`, `/srv/many`, and `/srv/full`.

The harness uses fixed port 4189. Only one verification instance runs at a time. `start` refuses while another instance state exists or port 4189 is in use. Do not double-drive an instance started by another run. Stop the existing one first.

Teardown:

```bash
.agents/skills/verify-remote-ssh/control stop
```

If the checkout does not build or start as it is, report that command and its output. Do not generate or record a verification result from a broken base.

## Doctor

Run this first whenever something looks wrong:

```bash
.agents/skills/verify-remote-ssh/control doctor
```

`doctor` is read-only. It checks that the recorded harness and browser processes are alive, port 4189 belongs to the recorded harness process, the panel page and `/sshd` fixture answer, the browser control host answers, and the built panel and service files still match the launch build and have not been overtaken by newer source or a different git HEAD. It prints `OK` lines and exits nonzero with `FAIL` lines when the instance should not be driven. If the build is stale or the checkout changed, run `control stop` then `control start`.

## Drive

Read [`features/README.md`](./features/README.md) and choose the matching feature file. Every recipe runs from the repository root in one persistent browser session.

```bash
CONTROL=.agents/skills/verify-remote-ssh/control
PORT=$($CONTROL info port)
KEY=$($CONTROL info keyPath)
```

`control info` prints the current SSH fixture port, key paths, isolated service home, and evidence directory. Never hardcode a port or `/tmp/remote-ssh-*` path from an earlier launch. `control browser ...` sends one action to the persistent browser:

```bash
$CONTROL browser goto /
$CONTROL browser click @servers-add-button
$CONTROL browser fill @server-form-host-input 127.0.0.1
$CONTROL browser click @server-form-save-button
$CONTROL browser wait-text @server-form-host-error 'Enter a host name'
```

Selectors are `@data-testid` (from `data-testid`), `@testid css` for a descendant, or a Playwright CSS selector such as `.file-row:has-text("notes.txt")`. Prefer `@testid` handles over text and position. On a kit `Button` or `Checkbox`, `click` and `check` act on the inner control. `browser eval` runs JavaScript in the panel page and is how to inspect `window.harness.clipboard`, `window.harness.toasts`, or focus. Run `control help` for every browser action.

The browser host starts on the desktop context (392 x 760). `browser device phone` switches to a Pixel 7 context at 360 x 740 with touch and coarse pointer. `browser goto /framed?theme=light&dir=...` opens the same panel in a sandboxed iframe as the host does. Use `control browser aria` and `screenshot` to capture evidence.

The SSH fixture and its side effects live in the disposable Docker container. Local side effects of the computer that runs OpenChamber, such as saved scrollback or downloaded files, are under the isolated `serviceHome` printed by `control info`; create folders there when a recipe needs them. Nothing writes to your real home, keyring, Downloads, or `~/.ssh/config`.

The repo also has Playwright and service suites (`bun run test:ui`, `bun run test`). They start their own harness on port 4189, so stop this instance before running them. They cover timing-sensitive edge cases that are hard to stage through the persistent browser, such as held uploads, cancelled deletes and lost connections.

## Evidence

Put proof artifacts under:

```text
/tmp/opencode/remote-ssh-verify/artifacts
```

Use a feature folder and name the step and state, for example `artifacts/files-and-editing/07-saved-editor.png` and `.aria.txt`. `control browser screenshot`, `aria`, and shell redirection of `text`/`value`/`eval` all write there. These files survive `control stop`.

Proof standards:

- Exercise the real user path in the panel. Do not call `/service/*` directly to create or read state, and do not edit stored files to fake a result.
- Capture the action and the resulting state. For a trust prompt, capture the prompt and then the connected state. For a save, capture the dirty editor and the saved state.
- Verify side effects alongside what is visible. For a remote file, read it back in the terminal or reload the folder and observe it. For a local download, read the file under `serviceHome`. For clipboard, toasts, and focus, inspect the harness value. For a test connection, confirm the empty server list and no saved keyring entry.
- Use mocks only where the harness already isolates a production boundary: the stand-in OpenChamber host, fake keyring, disposable `HOME`, and disposable OpenSSH container. Do not mock the panel or service under test.
- A test connection is a test mode. Verify what it skips by observing the resulting server list, `servers.json`, and keyring folder, not by trusting its label.
- Record the feature ID and entry point used with every artifact. If a precondition is unmet, report the attempted command and the missing precondition. Never report an unreachable entry point as verified through a different path.

The harness does not prove packaging in the desktop OpenChamber app, real system keyring behavior, a real user's `~/.ssh/config`, or macOS/Windows behavior. State that boundary when a change depends on it.

## Cleanup

Run:

```bash
.agents/skills/verify-remote-ssh/control stop
```

`stop` signals only the browser and harness processes recorded in its state file, waits for the harness to stop its service, ssh-agent and Docker container and remove its temporary folders, removes leftover recorded container and temp folders if the harness did not clean them, and removes runtime state, logs and scratch work. It never removes the artifacts folder. Confirm the artifacts still exist after stop. Never kill by process name and do not touch containers or processes this run did not record.

## Helpers

- `.agents/skills/verify-remote-ssh/control` is the executable CLI. Its subcommands are `start`, `doctor`, `stop`, `info`, `browser`, and `help`.
- `.agents/skills/verify-remote-ssh/browser-host.js` is the Playwright host started by `control start`. Do not run it directly.
- `.agents/skills/verify-remote-ssh/features/README.md` is the feature map index.
