# Remote SSH verification map

This directory is the maintained source for verifying the user-facing behavior of Remote SSH for OpenChamber. Read this index before driving the panel, then use the matching feature file as the recipe.

## Baseline preconditions

- Launch from the repository root with `.agents/skills/verify-remote-ssh/control start`.
- Run `.agents/skills/verify-remote-ssh/control doctor` and require every check to pass.
- Start each feature recipe from a freshly launched instance unless its preconditions say otherwise. The instance begins with no saved servers.
- Set `CONTROL=.agents/skills/verify-remote-ssh/control`, `PORT=$($CONTROL info port)`, and `KEY=$($CONTROL info keyPath)` after launch.
- Use the isolated `serviceHome` from `$CONTROL info serviceHome` for local Downloads and scrollback checks.
- Only one instance runs at a time because the harness owns port 4189. `start` refuses a second instance and refuses an occupied port.
- Never drive an instance this run did not start.

## Driving conventions

- Treat every command as literal. Run commands from the repository root.
- Browser state stays in one persistent session between `control browser` calls. `control browser device phone` switches to a second persistent Pixel 7 session; `control browser device desktop` switches back.
- Prefer stable handles such as `@testid` over text, CSS position, or tab order. Use CSS selectors only for rows matched by visible name, such as `.file-row:has-text("notes.txt")`.
- `control browser wait-text` waits for contained text and fails on timeout. `control browser text`, `value`, `attr`, `count`, and `eval` print observations without asserting.
- Capture evidence under `/tmp/opencode/remote-ssh-verify/artifacts/<feature>/`. `control stop` preserves it.
- Do not call `/service/*` directly to create or read application state. Use the panel the way a user does. Shell reads of artifacts, `serviceHome`, `servers.json`, and the isolated keyring folder are side-effect checks.

## Proof and skip reporting

- Capture the user action and the resulting state.
- Include a PNG screenshot and an ARIA snapshot or text transcript for the visible result.
- Verify side effects through a second user-facing view or the isolated files on disk. For example, read a saved remote file back in the terminal and inspect its bytes and mode, or read a downloaded local file under `serviceHome`.
- Record the feature ID and entry point used with every artifact, such as `05-saved-editor.png` after `Save` in the editor.
- Report an unreachable path with the attempted command and the unmet precondition. Do not report a skipped entry point as verified through another path.
- A passing proof covers only the surface and boundary exercised. The harness uses a stand-in OpenChamber host, fake `secret-tool`, isolated home, and disposable OpenSSH container. It does not prove the packaged desktop app or real keyring.

## Feature entry contract

Each feature file starts with an H1 title and one paragraph describing the user-visible behavior. It then uses exactly four H2 sections in this order.

1. `Sub-features` lists short IDs with one line for each behavior.
2. `How to get to it (user POV)` lists every user entry point.
3. `Driving it with control-remote-ssh` starts with `Preconditions:` and uses labeled bullets that pair each user action with an exact command and observable result.
4. `Gotchas` lists traps that can waste or invalidate a verification run.

Keep implementation details out of the map. Name only user paths, stable handles, required state, commands, and observable proof.

## Features

- [Servers and sign-in](./servers-and-sign-in.md) covers adding, trusting, connecting, editing, removing, copying SSH command, password and passphrase sign-in, SSH agent sign-in, project scope, and jump hosts.
- [Connection test and folder picker](./connection-test-and-folder-picker.md) covers Test connection, trust prompts, failures, no saved state, Browse folders, navigation, cancel and missing folders.
- [Terminal](./terminal.md) covers shell interaction, persistence across leaving and reloading, search, zoom, scrollback save and clear, exit and reconnect, and phone touch keys.
- [Files and editing](./files-and-editing.md) covers browsing, filtering, opening, editing, saving, conflicts, unsaved guards, create, rename, delete and read-only files.
- [Transfers](./transfers.md) covers upload, replace prompts, download location, local replace prompts, folder creation, progress bar and deterministic edge cases.
