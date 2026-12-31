# Servers and sign-in

Save servers and connect to them with a private key, a password, a key passphrase, or a key held by the SSH agent. A server can be trusted, edited, moved between project and All projects, copied as an SSH command, removed, or connected through another trusted saved server as a jump host.

## Sub-features

- `server-add-key` adds a server with a private key, asks to trust a new host, and connects.
- `server-trust` shows the new host fingerprint before sending credentials and stores trust for later connections.
- `server-copy` copies an SSH command with user, host, port and key path, and no password.
- `server-edit-remove` edits server fields, changes project scope, moves between groups, and removes a server after confirmation.
- `server-password` signs in with a password, can save it in the keyring, and never shows the saved value again.
- `server-passphrase` asks for a passphrase only for an encrypted key.
- `server-agent` signs in with the SSH agent without a key path or secret field.
- `server-suggestions` fills fields from a matching host in `~/.ssh/config` and marks ProxyJump hosts as not imported.
- `server-jump` connects through a saved trusted jump host, copies a command with `-J`, and refuses to remove a jump host in use.

## How to get to it (user POV)

- Choose `Add server` on the empty list, or the `+` on the All projects or This project group.
- Choose `Save and connect`, then trust the host fingerprint.
- Open a server row for its terminal, its folder button for Files, or its menu for Edit, Copy SSH command, Disconnect and Remove.
- Open the server menu from the server header for Edit, Copy SSH command, Disconnect and Remove.
- Choose Private key, Password or SSH agent in the Sign in with control, and choose a saved server in Jump host.

## Driving it with control-remote-ssh

Preconditions:

- Run from the repository root with `CONTROL=.agents/skills/verify-remote-ssh/control`, `PORT=$($CONTROL info port)` and `KEY=$($CONTROL info keyPath)`.
- Each block below starts from a fresh launch unless it continues the block above. The server list is showing with `@servers-empty`.
- `EV=$($CONTROL info evidenceDir)/servers-and-sign-in` is the artifact folder for this feature. Create it before redirecting shell output: `mkdir -p "$EV"`.

- **Add a key server and trust it.** Choose `Add server`, fill the form and choose `Save and connect`. Run:
  ```bash
  $CONTROL browser click @servers-add-button
  $CONTROL browser fill @server-form-host-input 127.0.0.1
  $CONTROL browser fill @server-form-port-input "$PORT"
  $CONTROL browser fill @server-form-user-input deploy
  $CONTROL browser fill @server-form-keyPath-input "$KEY"
  $CONTROL browser fill @server-form-name-input demo
  $CONTROL browser click @server-form-save-connect-button
  $CONTROL browser wait-visible @server-trust
  ```
  The dialog shows `Is this the right server?`, a `SHA256:` fingerprint and `Trust and connect`. Capture the prompt:
  ```bash
  $CONTROL browser screenshot "$EV/01-trust-prompt.png"
  $CONTROL browser aria "$EV/01-trust-prompt.aria.txt"
  ```
  Choose `Trust and connect`:
  ```bash
  $CONTROL browser click @server-trust-confirm-button
  $CONTROL browser wait-text @server-status Connected
  $CONTROL browser wait-text '@terminal .xterm-rows' '$'
  ```
  The server view shows `Connected` and a shell prompt.
- **Copy an SSH command.** Return to the list and choose Copy SSH command from the row menu:
  ```bash
  $CONTROL browser click @server-back-button
  $CONTROL browser wait-visible @servers
  $CONTROL browser rightclick '.server-row:has-text("demo")'
  $CONTROL browser click @server-menu-copy-button
  $CONTROL browser eval 'window.harness.clipboard.at(-1)'
  ```
  The clipboard contains `ssh -i <KEY> -p <PORT> -- deploy@127.0.0.1` with the actual values of `KEY` and `PORT`. It contains no password.
- **Edit, then remove.** Edit the name, save, then remove the server and confirm:
  ```bash
  $CONTROL browser rightclick '.server-row:has-text("demo")'
  $CONTROL browser click @server-menu-edit-button
  $CONTROL browser fill @server-form-name-input demo-renamed
  $CONTROL browser click @server-form-save-button
  $CONTROL browser wait-text @servers-all-group demo-renamed
  $CONTROL browser rightclick '.server-row:has-text("demo-renamed")'
  $CONTROL browser click @server-menu-remove-button
  $CONTROL browser wait-text @server-remove 'Remove demo-renamed?'
  $CONTROL browser click @server-remove-confirm-button
  $CONTROL browser wait-visible @servers-empty
  ```
  The list is empty after removal.
- **Password sign-in.** From a fresh launch, add a password server, trust it, connect, then edit it:
  ```bash
  $CONTROL browser click @servers-add-button
  $CONTROL browser fill @server-form-host-input 127.0.0.1
  $CONTROL browser fill @server-form-port-input "$PORT"
  $CONTROL browser fill @server-form-user-input admin
  $CONTROL browser fill @server-form-name-input pw
  $CONTROL browser click @server-form-auth-password
  $CONTROL browser fill @server-form-secret-input 'correct horse'
  $CONTROL browser click @server-form-save-connect-button
  $CONTROL browser wait-visible @server-trust
  $CONTROL browser click @server-trust-confirm-button
  $CONTROL browser wait-text @server-status Connected
  $CONTROL browser click @server-menu-button
  $CONTROL browser click @server-menu-edit-button
  $CONTROL browser value @server-form-secret-input
  $CONTROL browser attr @server-form-secret-input placeholder
  ```
  The saved password field is empty and its placeholder is `Saved`. Uncheck `Save password` before saving to make the next connection ask for it; the keyring entry is removed.
- **Encrypted key passphrase.** From a fresh launch, use the locked key path and its passphrase:
  ```bash
  $CONTROL browser click @servers-add-button
  $CONTROL browser fill @server-form-host-input 127.0.0.1
  $CONTROL browser fill @server-form-port-input "$PORT"
  $CONTROL browser fill @server-form-user-input deploy
  $CONTROL browser fill @server-form-keyPath-input "$($CONTROL info lockedKeyPath)"
  $CONTROL browser fill @server-form-name-input locked
  $CONTROL browser wait-visible @server-form-secret-input
  $CONTROL browser fill @server-form-secret-input 'open sesame'
  $CONTROL browser click @server-form-save-connect-button
  $CONTROL browser wait-visible @server-trust
  $CONTROL browser click @server-trust-confirm-button
  $CONTROL browser wait-text @server-status Connected
  ```
  The plain key path hides the passphrase field; the locked key shows it.
- **SSH agent sign-in.** From a fresh launch, choose SSH agent and connect without key or secret fields:
  ```bash
  $CONTROL browser click @servers-add-button
  $CONTROL browser fill @server-form-host-input 127.0.0.1
  $CONTROL browser fill @server-form-port-input "$PORT"
  $CONTROL browser fill @server-form-user-input deploy
  $CONTROL browser fill @server-form-name-input agent-srv
  $CONTROL browser click @server-form-auth-agent
  $CONTROL browser wait-hidden @server-form-keyPath-input
  $CONTROL browser wait-hidden @server-form-secret-input
  $CONTROL browser click @server-form-save-connect-button
  $CONTROL browser wait-visible @server-trust
  $CONTROL browser click @server-trust-confirm-button
  $CONTROL browser wait-text @server-status Connected
  $CONTROL browser click @server-menu-button
  $CONTROL browser click @server-menu-copy-button
  $CONTROL browser eval 'window.harness.clipboard.at(-1)'
  ```
  The server connects and the copied command is `ssh -p <PORT> -- deploy@127.0.0.1` with no `-i`.
- **Jump host.** From a fresh launch, save and trust a jump server, then add a target through it:
  ```bash
  $CONTROL browser click @servers-add-button
  $CONTROL browser fill @server-form-host-input 127.0.0.1
  $CONTROL browser fill @server-form-port-input "$PORT"
  $CONTROL browser fill @server-form-user-input deploy
  $CONTROL browser fill @server-form-keyPath-input "$KEY"
  $CONTROL browser fill @server-form-name-input jump-one
  $CONTROL browser click @server-form-save-connect-button
  $CONTROL browser wait-visible @server-trust
  $CONTROL browser click @server-trust-confirm-button
  $CONTROL browser wait-text @server-status Connected
  $CONTROL browser click @server-menu-button
  $CONTROL browser click @server-menu-disconnect-button
  $CONTROL browser click @server-back-button
  $CONTROL browser wait-visible @servers
  $CONTROL browser click @servers-all-add-button
  $CONTROL browser fill @server-form-host-input 127.0.0.1
  $CONTROL browser fill @server-form-port-input "$PORT"
  $CONTROL browser fill @server-form-user-input deploy
  $CONTROL browser fill @server-form-keyPath-input "$KEY"
  $CONTROL browser fill @server-form-name-input through
  $CONTROL browser select-label @server-form-jump-select 'jump-one (deploy@127.0.0.1)'
  $CONTROL browser click @server-form-save-connect-button
  $CONTROL browser wait-visible @server-trust
  $CONTROL browser click @server-trust-confirm-button
  $CONTROL browser wait-text @server-status Connected
  $CONTROL browser click @server-menu-button
  $CONTROL browser click @server-menu-copy-button
  $CONTROL browser eval 'window.harness.clipboard.at(-1)'
  ```
  The copied command includes `-J deploy@127.0.0.1:<PORT>`. Removing `jump-one` while `through` uses it is refused:
  ```bash
  $CONTROL browser click @server-back-button
  $CONTROL browser rightclick '.server-row:has-text("jump-one")'
  $CONTROL browser click @server-menu-remove-button
  $CONTROL browser click @server-remove-confirm-button
  $CONTROL browser wait-toast 'used as a jump host'
  $CONTROL browser toasts
  $CONTROL browser wait-visible '.server-row:has-text("jump-one")'
  ```
  The toast names `through` and says to change its Jump host first; `jump-one` remains in the list.
- **SSH config suggestions.** From a fresh launch, write a config into the isolated service home and choose the suggestion:
  ```bash
  cp "$KEY" "$($CONTROL info serviceHome)/.ssh/shop key"
  printf 'Host shop\n  HostName 127.0.0.1\n  Port %s\n  User deploy\n  IdentityFile "~/.ssh/shop key"\nHost shop-db\n  ProxyJump shop\n' "$PORT" > "$($CONTROL info serviceHome)/.ssh/config"
  $CONTROL browser click @servers-add-button
  $CONTROL browser fill @server-form-host-input sho
  $CONTROL browser wait-visible @server-form-host-suggestion-shop-db
  $CONTROL browser text @server-form-host-suggestion-shop-db
  $CONTROL browser click @server-form-host-suggestion-shop
  $CONTROL browser value @server-form-user-input
  $CONTROL browser value @server-form-keyPath-input
  $CONTROL browser value @server-form-port-input
  ```
  `shop-db` contains `not imported`. Choosing `shop` fills `deploy`, `~/.ssh/shop key` and `<PORT>`.

Proof for this feature: capture the trust prompt and the connected server, then verify the saved server from the list or terminal. Save artifacts under `/tmp/opencode/remote-ssh-verify/artifacts/servers-and-sign-in/` with the step and state in the name.

## Gotchas

- The SSH key environment resets on every launch. Read `PORT` and `KEY` again after `start`; never reuse values from an earlier run.
- Trust belongs to each saved server entry. A second server on the same host and port asks for trust again until it is saved after a trusted test.
- The password fixture for `admin` is `correct horse`. The locked key passphrase is `open sesame`.
- SSH agent sign-in needs the harness ssh-agent; the harness starts it with the `deploy` key loaded. Do not set `SSH_AUTH_SOCK` to your own agent.
- The jump host must be trusted before the select offers it. Its option label includes the user and host, such as `jump-one (deploy@127.0.0.1)`. A fresh server cannot choose itself, and a jump host cannot use another jump host.
- Removing a server asks for confirmation. Refusing to remove a jump host in use shows a toast and keeps both servers; confirm the refused row is still listed before continuing.
- Removing an unused server is immediate after confirmation in this harness. Confirm the list no longer shows it before claiming removal.
- The host suggestion test depends on the isolated service home from `$CONTROL info serviceHome`; never write to your real `~/.ssh/config`.
