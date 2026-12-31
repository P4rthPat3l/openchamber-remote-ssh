# Connection test and folder picker

Test connection checks the values in the Add or Edit server form on a temporary connection without saving a server, secret, or trust. Browse folders uses the same temporary connection to list only removable folders, navigate the remote tree, and fill the server's folder field.

## Sub-features

- `probe-trust` asks to trust a new host before sending credentials and connects after Trust and test.
- `probe-success` shows `Connected to <host> as <user>.` and saves nothing when the form closes.
- `probe-change` discards the result and trust when the host or port changes.
- `probe-errors` reports a missing password, a refused password, and a missing key under the right field or under Test.
- `folder-browse` opens Choose a folder over the temporary connection, lists only folders, and fills the folder field with the chosen path.
- `folder-nav` supports Up, Home, folder rows, empty folders, and Cancel leaving the field unchanged.
- `folder-missing` reports a missing folder and disables Use this folder until a folder loads.
- `folder-reuse` reuses the form's trusted connection for later Browse and Save without asking trust again.

## How to get to it (user POV)

- Open Add server or Edit server, fill host, user, sign-in and optional folder, then choose `Test connection`.
- Choose the folder button beside `Folder on the server` to open `Choose a folder`.
- Choose `Trust and test` or `Trust and browse` in the trust dialog.
- Choose `Cancel` or `Use this folder` in the folder window.

## Driving it with control-remote-ssh

Preconditions:

- Run from the repository root with `CONTROL=.agents/skills/verify-remote-ssh/control`, `PORT=$($CONTROL info port)` and `KEY=$($CONTROL info keyPath)`.
- Each block starts from a fresh launch with the server list showing `@servers-empty`.
- `EV=$($CONTROL info evidenceDir)/connection-test-and-folder-picker` is the artifact folder for this feature. Create it before redirecting shell output: `mkdir -p "$EV"`.

- **Test a key connection and save nothing.** Open the form, fill it, choose Test connection, trust the host and choose Back:
  ```bash
  $CONTROL browser click @servers-add-button
  $CONTROL browser fill @server-form-host-input 127.0.0.1
  $CONTROL browser fill @server-form-port-input "$PORT"
  $CONTROL browser fill @server-form-user-input deploy
  $CONTROL browser fill @server-form-keyPath-input "$KEY"
  $CONTROL browser fill @server-form-name-input checked
  $CONTROL browser click @server-form-test-button
  $CONTROL browser wait-visible @server-form-trust
  $CONTROL browser text @server-form-trust
  $CONTROL browser screenshot "$EV/01-form-trust.png"
  $CONTROL browser aria "$EV/01-form-trust.aria.txt"
  $CONTROL browser click @server-form-trust-confirm-button
  $CONTROL browser wait-text @server-form-test-result 'Connected to 127.0.0.1 as deploy.'
  $CONTROL browser click @server-form-back-button
  $CONTROL browser wait-visible @servers-empty
  test ! -e "$($CONTROL info dataDir)/servers.json" && echo no-servers-file
  ```
  The trust dialog contains `SHA256:` and the confirm button says `Trust and test`. After Back, the list is empty and `no-servers-file` is printed.
- **Changing the host clears the result and trust.** Reopen the form, run a successful test, then edit the host, restore it and test again:
  ```bash
  $CONTROL browser click @servers-add-button
  $CONTROL browser fill @server-form-host-input 127.0.0.1
  $CONTROL browser fill @server-form-port-input "$PORT"
  $CONTROL browser fill @server-form-user-input deploy
  $CONTROL browser fill @server-form-keyPath-input "$KEY"
  $CONTROL browser fill @server-form-name-input changed
  $CONTROL browser click @server-form-test-button
  $CONTROL browser wait-visible @server-form-trust
  $CONTROL browser click @server-form-trust-confirm-button
  $CONTROL browser wait-text @server-form-test-result 'Connected to 127.0.0.1 as deploy.'
  $CONTROL browser fill @server-form-host-input 127.0.0.2
  $CONTROL browser wait-hidden @server-form-test-result
  $CONTROL browser fill @server-form-host-input 127.0.0.1
  $CONTROL browser click @server-form-test-button
  $CONTROL browser wait-visible @server-form-trust
  $CONTROL browser click @server-form-trust-cancel-button
  $CONTROL browser wait-hidden @server-form-trust
  ```
  Changing the host removes the success result; testing the restored host asks for trust again.
- **Password mistakes and retry.** Choose Password for `admin`; test without a password, with a wrong one, then with the right one:
  ```bash
  $CONTROL browser click @servers-add-button
  $CONTROL browser fill @server-form-host-input 127.0.0.1
  $CONTROL browser fill @server-form-port-input "$PORT"
  $CONTROL browser fill @server-form-user-input admin
  $CONTROL browser fill @server-form-name-input password-check
  $CONTROL browser click @server-form-auth-password
  $CONTROL browser click @server-form-test-button
  $CONTROL browser wait-text @server-form-secret-error 'Type the password to test.'
  $CONTROL browser fill @server-form-secret-input wrong
  $CONTROL browser click @server-form-test-button
  $CONTROL browser wait-visible @server-form-trust
  $CONTROL browser click @server-form-trust-confirm-button
  $CONTROL browser wait-text @server-form-test-error 'Could not sign in'
  $CONTROL browser wait-text @server-form-test-error 'did not accept'
  $CONTROL browser fill @server-form-secret-input 'correct horse'
  $CONTROL browser click @server-form-test-button
  $CONTROL browser wait-text @server-form-test-result 'Connected to 127.0.0.1 as admin.'
  $CONTROL browser click @server-form-back-button
  $CONTROL browser wait-visible @servers-empty
  test -z "$(ls -A "$($CONTROL info dataDir)/keyring")" && echo keyring-empty
  ```
  The missing password appears under the password field. The refused password appears under Test connection. The right password connects without trusting again, and `keyring-empty` shows Test saved no password.
- **Browse folders and save the chosen folder.** Open the picker from the form, trust and browse, move into `sub`, pick it with Use this folder, then Save and connect:
  ```bash
  $CONTROL browser click @servers-add-button
  $CONTROL browser fill @server-form-host-input 127.0.0.1
  $CONTROL browser fill @server-form-port-input "$PORT"
  $CONTROL browser fill @server-form-user-input deploy
  $CONTROL browser fill @server-form-keyPath-input "$KEY"
  $CONTROL browser fill @server-form-name-input picker
  $CONTROL browser fill @server-form-folder-input /srv/files
  $CONTROL browser click @server-form-folder-browse-button
  $CONTROL browser wait-visible @server-form-trust
  $CONTROL browser text @server-form-trust
  $CONTROL browser click @server-form-trust-confirm-button
  $CONTROL browser wait-visible @server-form-folder-picker
  $CONTROL browser wait-text @folder-picker-path '/srv/files'
  $CONTROL browser text @server-form-folder-picker
  $CONTROL browser screenshot "$EV/02-folder-picker.png"
  $CONTROL browser aria "$EV/02-folder-picker.aria.txt"
  $CONTROL browser click '[data-testid="folder-picker-list"] button:has-text("sub")'
  $CONTROL browser wait-text @folder-picker-path '/srv/files/sub'
  $CONTROL browser click '[data-testid="folder-picker-list"] button:has-text("inner")'
  $CONTROL browser wait-text @folder-picker-path '/srv/files/sub/inner'
  $CONTROL browser wait-text @folder-picker-list 'No folders here.'
  $CONTROL browser click @folder-picker-up-button
  $CONTROL browser wait-text @folder-picker-path '/srv/files/sub'
  $CONTROL browser click @folder-picker-home-button
  $CONTROL browser wait-text @folder-picker-path '/home/deploy'
  $CONTROL browser click @server-form-folder-picker-cancel-button
  $CONTROL browser wait-hidden @server-form-folder-picker
  $CONTROL browser value @server-form-folder-input
  ```
  The picker shows only folders; `notes.txt` is absent. Cancel leaves the folder field at `/srv/files`. Choose Browse again, pick `sub`, and save:
  ```bash
  $CONTROL browser click @server-form-folder-browse-button
  $CONTROL browser wait-visible @server-form-folder-picker
  $CONTROL browser wait-hidden @server-form-trust
  $CONTROL browser wait-text @folder-picker-path '/srv/files'
  $CONTROL browser click '[data-testid="folder-picker-list"] button:has-text("sub")'
  $CONTROL browser wait-text @folder-picker-path '/srv/files/sub'
  $CONTROL browser click @server-form-folder-picker-confirm-button
  $CONTROL browser wait-hidden @server-form-folder-picker
  $CONTROL browser value @server-form-folder-input
  $CONTROL browser click @server-form-save-connect-button
  $CONTROL browser wait-text @server-status Connected
  $CONTROL browser wait-hidden @server-trust
  $CONTROL browser type pwd
  $CONTROL browser key Enter
  $CONTROL browser wait-text '@terminal .xterm-rows' '/srv/files/sub'
  ```
  The folder field becomes `/srv/files/sub`. Save connects without asking trust again, and `pwd` prints `/srv/files/sub`.
- **Missing folder, then Home.** From a fresh launch, browse `/srv/nothing`:
  ```bash
  $CONTROL browser click @servers-add-button
  $CONTROL browser fill @server-form-host-input 127.0.0.1
  $CONTROL browser fill @server-form-port-input "$PORT"
  $CONTROL browser fill @server-form-user-input deploy
  $CONTROL browser fill @server-form-keyPath-input "$KEY"
  $CONTROL browser fill @server-form-name-input missing-folder
  $CONTROL browser fill @server-form-folder-input /srv/nothing
  $CONTROL browser click @server-form-folder-browse-button
  $CONTROL browser wait-visible @server-form-trust
  $CONTROL browser click @server-form-trust-confirm-button
  $CONTROL browser wait-visible @server-form-folder-picker
  $CONTROL browser wait-text @folder-picker-error 'There is no folder at /srv/nothing.'
  $CONTROL browser eval 'document.querySelector("[data-testid=\"server-form-folder-picker-confirm-button\"] button").disabled'
  $CONTROL browser click @folder-picker-home-button
  $CONTROL browser wait-text @folder-picker-path '/home/deploy'
  $CONTROL browser wait-visible '[data-testid="folder-picker-list"] button:has-text("projects")'
  $CONTROL browser click @server-form-folder-picker-cancel-button
  $CONTROL browser value @server-form-folder-input
  ```
  The error names `/srv/nothing`, Use this folder is disabled (`true`), Home loads `/home/deploy` with `projects`, and Cancel leaves the typed folder unchanged.

Proof for this feature: capture the form trust dialog and the open folder picker, plus the connected terminal at the chosen folder. Save artifacts under `/tmp/opencode/remote-ssh-verify/artifacts/connection-test-and-folder-picker/`.

## Gotchas

- A test connection does not add a server. The server list stays empty and `servers.json` stays absent until Save.
- Trust given during a test belongs only to that open form. Changing host or port discards it; closing the form discards it. Saving with the same host and port stores it.
- The typed password is never saved by Test, even if the Save password box is ticked. Check the keyring folder is empty after closing the form.
- A wrong password keeps the form open and shows the error under Test connection; the right retry does not ask for trust again for the same host and port.
- Browse folders lists folders only, including hidden folders and folder links. Files such as `notes.txt` must not appear.
- `Use this folder` is disabled while a folder is loading or when no folder has loaded. Use `eval` on the button's `disabled` property rather than relying on an empty `attr` output.
- Cancel closes the picker and keeps the field as typed; it does not discard the form's trusted probe connection.
- The repo's existing `tests/ui/probe.spec.ts` covers more failure timing such as a locked keyring and stale probe answers.
