# Transfers

Transfers upload files from the computer running OpenChamber to the server, download remote files to a chosen local folder, ask before replacing files on either side, remember the last save folder, create folders while saving, and show a transfer bar with progress, errors and retry.

## Sub-features

- `transfer-upload` uploads one or more files through the file picker and shows them in the folder list.
- `transfer-replace` asks once before replacing matching remote files and leaves them untouched on Cancel.
- `transfer-download` downloads a remote file through the row button, row menu or file reader menu into a chosen local folder, starting in Downloads or the last folder used.
- `transfer-save-nav` lists local folders, moves up, and creates a new folder while saving.
- `transfer-local-replace` asks before replacing a matching local file and leaves it untouched on Cancel.
- `transfer-retry` shows a failed upload with Try again and retries after the missing folder is restored.
- `transfer-timing` covers progress bar, held actions and Cancel while running through the repo's deterministic Playwright spec.

## How to get to it (user POV)

- In Files, choose Upload files or choose Upload files from an empty folder, then pick files in the system picker.
- Download a row with its Download button, or choose Download from the row menu or the file reader's Download button.
- In the Save window, choose Downloads or a folder, move Up, create a folder with New folder, and confirm with Save here.
- Choose Replace or Cancel when the same name already exists on the server or on the local computer.
- Choose Try again or Cancel/Dismiss in the transfer bar.

## Driving it with control-remote-ssh

Preconditions:

- Run from the repository root with `CONTROL=.agents/skills/verify-remote-ssh/control`, `PORT=$($CONTROL info port)` and `KEY=$($CONTROL info keyPath)`.
- Start from a fresh launch with `EV=$($CONTROL info evidenceDir)/transfers`, `WORK=$($CONTROL info workDir)` and `SERVICE_HOME=$($CONTROL info serviceHome)`. Create it before redirecting shell output: `mkdir -p "$EV"`.
- The first block creates a connected server named `xfer`, a remote folder `/tmp/verify-xfer`, and local upload files:
  ```bash
  $CONTROL browser click @servers-add-button
  $CONTROL browser fill @server-form-host-input 127.0.0.1
  $CONTROL browser fill @server-form-port-input "$PORT"
  $CONTROL browser fill @server-form-user-input deploy
  $CONTROL browser fill @server-form-keyPath-input "$KEY"
  $CONTROL browser fill @server-form-name-input xfer
  $CONTROL browser click @server-form-save-connect-button
  $CONTROL browser wait-visible @server-trust
  $CONTROL browser click @server-trust-confirm-button
  $CONTROL browser wait-text @server-status Connected
  $CONTROL browser click @terminal
  $CONTROL browser type 'rm -rf /tmp/verify-xfer && mkdir -p /tmp/verify-xfer && echo xfer-ready-42'
  $CONTROL browser key Enter
  $CONTROL browser wait-text '@terminal .xterm-rows' 'xfer-ready-42'
  mkdir -p "$WORK" "$SERVICE_HOME/Downloads/work/deeper"
  printf 'uploaded-one-7' > "$WORK/one.txt"
  $CONTROL browser click @server-tabs-files
  $CONTROL browser wait-visible @files-path-input
  $CONTROL browser fill @files-path-input /tmp/verify-xfer
  $CONTROL browser press @files-path-input Enter
  $CONTROL browser wait-visible @files-empty
  ```

- **Upload and confirm remote bytes.** Upload `one.txt`, check the row, then read the bytes back in the terminal:
  ```bash
  $CONTROL browser set-files @files-upload-button-input "$WORK/one.txt"
  $CONTROL browser wait-text @transfer-bar 'Uploaded one.txt'
  $CONTROL browser wait-visible '.file-row:has-text("one.txt")'
  $CONTROL browser screenshot "$EV/01-uploaded.png"
  $CONTROL browser aria "$EV/01-uploaded.aria.txt"
  $CONTROL browser click @transfer-bar-dismiss-button
  $CONTROL browser wait-hidden @transfer-bar
  $CONTROL browser click @server-tabs-terminal
  $CONTROL browser click @terminal
  $CONTROL browser type 'cat /tmp/verify-xfer/one.txt; echo check-7'
  $CONTROL browser key Enter
  $CONTROL browser wait-text '@terminal .xterm-rows' 'uploaded-one-7'
  $CONTROL browser wait-text '@terminal .xterm-rows' 'check-7'
  $CONTROL browser click @server-tabs-files
  ```
  The transfer bar says `Uploaded one.txt`, the list shows `one.txt`, and the terminal prints `uploaded-one-7`.
- **Replace a remote file only after confirmation.** Upload `two.txt`, attempt a replacement and cancel, then confirm:
  ```bash
  printf 'old-two' > "$WORK/two.txt"
  $CONTROL browser set-files @files-upload-button-input "$WORK/two.txt"
  $CONTROL browser wait-text @transfer-bar 'Uploaded two.txt'
  $CONTROL browser click @transfer-bar-dismiss-button
  $CONTROL browser wait-hidden @transfer-bar
  $CONTROL browser wait-visible '.file-row:has-text("two.txt")'
  printf 'newer-two-9' > "$WORK/two.txt"
  $CONTROL browser set-files @files-upload-button-input "$WORK/two.txt"
  $CONTROL browser wait-visible @files-replace
  $CONTROL browser text @files-replace
  $CONTROL browser screenshot "$EV/02-replace-upload.png"
  $CONTROL browser click @files-replace-cancel-button
  $CONTROL browser wait-hidden @files-replace
  $CONTROL browser click @files-refresh-button
  $CONTROL browser text '.file-row:has-text("two.txt")'
  $CONTROL browser set-files @files-upload-button-input "$WORK/two.txt"
  $CONTROL browser wait-visible @files-replace
  $CONTROL browser click @files-replace-confirm-button
  $CONTROL browser wait-text @transfer-bar 'Uploaded two.txt'
  $CONTROL browser click @transfer-bar-dismiss-button
  $CONTROL browser wait-hidden @transfer-bar
  $CONTROL browser text '.file-row:has-text("two.txt")'
  $CONTROL browser click @server-tabs-terminal
  $CONTROL browser click @terminal
  $CONTROL browser type 'cat /tmp/verify-xfer/two.txt; echo two-check-9'
  $CONTROL browser key Enter
  $CONTROL browser wait-text '@terminal .xterm-rows' 'newer-two-9'
  $CONTROL browser click @server-tabs-files
  ```
  Cancel leaves `two.txt` at the old 7 B size. Confirm replaces it, and the terminal prints `newer-two-9`.
- **Download through the row button, navigate and save.** Create `compose.yml` on the server and download it with the row Download button:
  ```bash
  $CONTROL browser click @server-tabs-terminal
  $CONTROL browser click @terminal
  $CONTROL browser type 'printf "remote" > /tmp/verify-xfer/compose.yml; echo compose-2'
  $CONTROL browser key Enter
  $CONTROL browser wait-text '@terminal .xterm-rows' 'compose-2'
  $CONTROL browser click @server-tabs-files
  $CONTROL browser click @files-refresh-button
  $CONTROL browser wait-visible '.file-row:has-text("compose.yml")'
  $CONTROL browser hover '.file-row:has-text("compose.yml")'
  $CONTROL browser click '.file-line:has-text("compose.yml") [data-testid^="files-row-download-button-"]'
  $CONTROL browser wait-visible @save
  $CONTROL browser text @save
  $CONTROL browser screenshot "$EV/03-save-dialog.png"
  $CONTROL browser click @save-downloads-button
  $CONTROL browser wait-text @save-folder '~/Downloads'
  $CONTROL browser click @save-folder-0
  $CONTROL browser wait-text @save-folder '~/Downloads/work'
  $CONTROL browser click @save-folder-0
  $CONTROL browser wait-text @save-folder '~/Downloads/work/deeper'
  $CONTROL browser click @save-up-button
  $CONTROL browser wait-text @save-folder '~/Downloads/work'
  $CONTROL browser click @save-confirm-button
  $CONTROL browser wait-text @transfer-bar 'Saved compose.yml'
  $CONTROL browser wait-text @transfer-bar '~/Downloads/work'
  $CONTROL browser screenshot "$EV/04-download-done.png"
  $CONTROL browser click @transfer-bar-dismiss-button
  $CONTROL browser wait-hidden @transfer-bar
  cat "$SERVICE_HOME/Downloads/work/compose.yml"
  ```
  The Save window starts with its local folder list, navigating into `work/deeper` and Up back to `work` saves the file there, the bar says `Saved compose.yml` and `~/Downloads/work`, and the host file contains `remote`.
- **Download through the row menu and create a folder while saving.** The Save window starts in the last folder used. Create `releases` there:
  ```bash
  $CONTROL browser rightclick '.file-row:has-text("compose.yml")'
  $CONTROL browser click @files-menu-download-button
  $CONTROL browser wait-visible @save
  $CONTROL browser wait-text @save-folder '~/Downloads/work'
  $CONTROL browser click @save-new-folder-button
  $CONTROL browser wait-visible @save-new-folder
  $CONTROL browser fill @save-new-folder-name-input releases
  $CONTROL browser press @save-new-folder-name-input Enter
  $CONTROL browser wait-hidden @save-new-folder
  $CONTROL browser wait-text @save-folder '~/Downloads/work/releases'
  $CONTROL browser click @save-confirm-button
  $CONTROL browser wait-text @transfer-bar 'Saved compose.yml'
  $CONTROL browser click @transfer-bar-dismiss-button
  $CONTROL browser wait-hidden @transfer-bar
  cat "$SERVICE_HOME/Downloads/work/releases/compose.yml"
  ```
  The new folder appears and is selected, and the second copy contains `remote`.
- **Replace a local file through the reader Download button.** Put `mine` in the local copy, then download from the open reader:
  ```bash
  printf 'mine' > "$SERVICE_HOME/Downloads/work/releases/compose.yml"
  $CONTROL browser click '.file-row:has-text("compose.yml")'
  $CONTROL browser wait-visible @file-reader
  $CONTROL browser click @file-download-button
  $CONTROL browser wait-visible @save
  $CONTROL browser wait-text @save-folder '~/Downloads/work/releases'
  $CONTROL browser click @save-confirm-button
  $CONTROL browser wait-visible @save-replace
  $CONTROL browser text @save-replace
  $CONTROL browser click @save-replace-cancel-button
  $CONTROL browser wait-hidden @save-replace
  $CONTROL browser click @save-cancel-button
  $CONTROL browser wait-hidden @save
  cat "$SERVICE_HOME/Downloads/work/releases/compose.yml"
  $CONTROL browser click @file-download-button
  $CONTROL browser wait-visible @save
  $CONTROL browser click @save-confirm-button
  $CONTROL browser wait-visible @save-replace
  $CONTROL browser click @save-replace-confirm-button
  $CONTROL browser wait-hidden @save-replace
  $CONTROL browser wait-text @transfer-bar 'Saved compose.yml'
  $CONTROL browser click @transfer-bar-dismiss-button
  $CONTROL browser wait-hidden @transfer-bar
  cat "$SERVICE_HOME/Downloads/work/releases/compose.yml"
  $CONTROL browser click @file-back-button
  $CONTROL browser wait-visible '.file-row:has-text("compose.yml")'
  ```
  Cancel leaves the local file as `mine`. Confirm replaces it with `remote` and closes the reader's download flow back to the folder.
- **Retry a failed upload after restoring the folder.** Create an inner folder, show it, remove it remotely, upload, restore it and choose Try again:
  ```bash
  $CONTROL browser click @server-tabs-terminal
  $CONTROL browser click @terminal
  $CONTROL browser type 'mkdir /tmp/verify-xfer/inner; echo inner-made-2'
  $CONTROL browser key Enter
  $CONTROL browser wait-text '@terminal .xterm-rows' 'inner-made-2'
  $CONTROL browser click @server-tabs-files
  $CONTROL browser fill @files-path-input /tmp/verify-xfer/inner
  $CONTROL browser press @files-path-input Enter
  $CONTROL browser wait-visible @files-empty
  $CONTROL browser click @server-tabs-terminal
  $CONTROL browser click @terminal
  $CONTROL browser type 'rmdir /tmp/verify-xfer/inner; echo inner-gone-2'
  $CONTROL browser key Enter
  $CONTROL browser wait-text '@terminal .xterm-rows' 'inner-gone-2'
  printf 'retry-bytes-8' > "$WORK/retry.txt"
  $CONTROL browser click @server-tabs-files
  $CONTROL browser set-files @files-upload-button-input "$WORK/retry.txt"
  $CONTROL browser wait-text @transfer-bar 'is gone on 127.0.0.1, so retry.txt was not uploaded.'
  $CONTROL browser wait-visible @transfer-bar-retry-button
  $CONTROL browser screenshot "$EV/05-upload-failed.png"
  $CONTROL browser click @server-tabs-terminal
  $CONTROL browser click @terminal
  $CONTROL browser type 'mkdir /tmp/verify-xfer/inner; echo inner-restored-2'
  $CONTROL browser key Enter
  $CONTROL browser wait-text '@terminal .xterm-rows' 'inner-restored-2'
  $CONTROL browser click @transfer-bar-retry-button
  $CONTROL browser wait-text @transfer-bar 'Uploaded retry.txt'
  $CONTROL browser click @transfer-bar-dismiss-button
  $CONTROL browser wait-hidden @transfer-bar
  $CONTROL browser click @server-tabs-files
  $CONTROL browser click @files-refresh-button
  $CONTROL browser wait-visible '.file-row:has-text("retry.txt")'
  ```
  The failure message names `/tmp/verify-xfer/inner` and shows Try again. After restoring the folder, Try again uploads without picking the file again and the row appears.

Proof for this feature: capture the uploaded list, the Save window, the download result bar and the failed-upload bar. Read local downloads under `$SERVICE_HOME` and remote uploads in the terminal. Save artifacts under `/tmp/opencode/remote-ssh-verify/artifacts/transfers/`.

## Gotchas

- The local computer in this harness is the service home from `$CONTROL info serviceHome`, not your real Downloads. Create `Downloads` under it before expecting the Downloads shortcut to list it.
- New local files get the remote file's permissions, narrowed by the process umask, and stay readable and writable by their owner. Local files created by the test shell keep their own mode when replaced.
- The Save window remembers the last folder used by the service. A fresh launch starts from Downloads; later downloads start where the last one saved.
- Replacing a remote file asks once for all matching names; Cancel leaves the server file untouched. Replacing a local file asks in a second dialog after choosing the save location.
- Retry needs the chosen remote folder restored. The panel does not recreate a missing folder and does not require picking the file again.
- The progress bar, held actions and Cancel during a running upload are timing-sensitive with the persistent CLI. The repo's `tests/ui/transfers.spec.ts` holds upload parts with a route and covers those states deterministically. Stop this instance first because that spec starts its own harness on port 4189:
  ```bash
  .agents/skills/verify-remote-ssh/control stop
  bunx playwright test tests/ui/transfers.spec.ts
  ```
- Folders cannot be uploaded. Choosing a folder through drag and drop is refused; the file picker path is the user entry point in this map.
