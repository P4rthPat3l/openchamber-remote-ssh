# Files and editing

Files browses folders on a connected server, filters names, opens text files in an editor, saves changes with permission and line-ending preservation, guards unsaved drafts, resolves server changes with explicit choices, and creates, renames or deletes items. Mixed line endings open read-only, while binary and large files show size and Download instead.

## Sub-features

- `files-browse` opens the server folder, accepts a typed path, shows folders first and hidden files, and reports missing, denied, empty and cut lists.
- `files-filter` narrows loaded rows by name, shows No matches, and clears with the button, Escape or a folder change.
- `files-open-edit-save` opens a text file with line numbers, marks unsaved changes, saves with Save or Ctrl+S, and keeps permissions and CRLF bytes.
- `files-readonly` opens mixed or old Mac line endings read-only and shows size for binary or large files.
- `files-conflict` offers Reload, Overwrite and Keep editing when the server file changed.
- `files-unsaved` warns before leaving an unsaved editor and keeps or discards the draft as chosen.
- `files-create-rename-delete` creates files and folders, renames, deletes, and refuses taken names.
- `files-shortcuts` supports Alt+N, Alt+Shift+N, F2 and Delete outside text fields.

## How to get to it (user POV)

- Open a connected server, choose the Files tab, or choose the folder button on a server row.
- Type a path in the folder bar and press Enter, or open folders and files in the list.
- Choose New file, New folder or Upload above the list, or open a row menu with right click, the menu button, or Shift+F10.
- Open a file to edit it, choose Save, and choose Back to the folder.
- Choose Back on file, server or disconnect dialogs when unsaved changes ask.

## Driving it with control-remote-ssh

Preconditions:

- Run from the repository root with `CONTROL=.agents/skills/verify-remote-ssh/control`, `PORT=$($CONTROL info port)` and `KEY=$($CONTROL info keyPath)`.
- Start from a fresh launch with `EV=$($CONTROL info evidenceDir)/files-and-editing`. Create it before redirecting shell output: `mkdir -p "$EV"`.
- The blocks below run in order in one session. The first block creates a connected key server named `files` and a test folder `/tmp/verify-files`:
  ```bash
  $CONTROL browser click @servers-add-button
  $CONTROL browser fill @server-form-host-input 127.0.0.1
  $CONTROL browser fill @server-form-port-input "$PORT"
  $CONTROL browser fill @server-form-user-input deploy
  $CONTROL browser fill @server-form-keyPath-input "$KEY"
  $CONTROL browser fill @server-form-name-input files
  $CONTROL browser click @server-form-save-connect-button
  $CONTROL browser wait-visible @server-trust
  $CONTROL browser click @server-trust-confirm-button
  $CONTROL browser wait-text @server-status Connected
  $CONTROL browser click @terminal
  $CONTROL browser type 'rm -rf /tmp/verify-files && mkdir -p /tmp/verify-files && printf "one\ntwo\n" > /tmp/verify-files/notes.txt && chmod 640 /tmp/verify-files/notes.txt && echo made-42'
  $CONTROL browser key Enter
  $CONTROL browser wait-text '@terminal .xterm-rows' 'made-42'
  $CONTROL browser click @server-tabs-files
  $CONTROL browser wait-visible @files-path-input
  $CONTROL browser fill @files-path-input /tmp/verify-files
  $CONTROL browser press @files-path-input Enter
  $CONTROL browser wait-visible '.file-row:has-text("notes.txt")'
  ```

- **Browse fixtures and filter.** Open `/srv/files`, inspect ordered rows and hidden files, filter, clear, and visit a missing folder:
  ```bash
  $CONTROL browser fill @files-path-input /srv/files
  $CONTROL browser press @files-path-input Enter
  $CONTROL browser wait-visible '.file-row:has-text("notes.txt")'
  $CONTROL browser text '[data-testid="files-row-0"]'
  $CONTROL browser wait-visible '.file-row:has-text(".hidden")'
  $CONTROL browser screenshot "$EV/01-folder-list.png"
  $CONTROL browser aria "$EV/01-folder-list.aria.txt"
  $CONTROL browser fill @files-filter-input notes
  $CONTROL browser wait-visible '.file-row:has-text("notes.txt")'
  $CONTROL browser wait-hidden '.file-row:has-text("Beta")'
  $CONTROL browser fill @files-filter-input nothing
  $CONTROL browser wait-text @files-no-matches 'No matches'
  $CONTROL browser click @files-filter-clear-button
  $CONTROL browser value @files-filter-input
  $CONTROL browser fill @files-filter-input notes
  $CONTROL browser press @files-filter-input Escape
  $CONTROL browser value @files-filter-input
  $CONTROL browser fill @files-path-input /srv/files/gone
  $CONTROL browser press @files-path-input Enter
  $CONTROL browser wait-text @files-error 'There is no folder at /srv/files/gone.'
  $CONTROL browser click @files-error-up-button
  $CONTROL browser wait-visible '.file-row:has-text("notes.txt")'
  $CONTROL browser fill @files-path-input /srv/many
  $CONTROL browser press @files-path-input Enter
  $CONTROL browser wait-text @files-more '1 more item is not shown.'
  $CONTROL browser fill @files-path-input /tmp/verify-files
  $CONTROL browser press @files-path-input Enter
  $CONTROL browser wait-visible '.file-row:has-text("notes.txt")'
  ```
  Row 0 is a folder (`Beta`), hidden `.hidden` is listed, the filter leaves `notes.txt`, Escape clears the filter, the missing folder shows its path and an error with Up, and `/srv/many` says one more item is not shown.
- **Open, edit and save with Ctrl+S.** Open `notes.txt`, edit it, save with the shortcut and confirm remote bytes and mode in the terminal:
  ```bash
  $CONTROL browser click '.file-row:has-text("notes.txt")'
  $CONTROL browser wait-visible @file-reader
  $CONTROL browser wait-text @file-status Saved
  $CONTROL browser value @file-editor-input
  $CONTROL browser fill @file-editor-input $'one\ntwo\nthree\n'
  $CONTROL browser wait-text @file-status 'Unsaved changes'
  $CONTROL browser screenshot "$EV/02-unsaved-editor.png"
  $CONTROL browser key Control+s
  $CONTROL browser wait-text @file-status Saved
  $CONTROL browser screenshot "$EV/03-saved-editor.png"
  $CONTROL browser aria "$EV/03-saved-editor.aria.txt"
  $CONTROL browser click @file-back-button
  $CONTROL browser wait-visible '.file-row:has-text("notes.txt")'
  $CONTROL browser click '.file-row:has-text("notes.txt")'
  $CONTROL browser value @file-editor-input
  $CONTROL browser click @server-tabs-terminal
  $CONTROL browser click @terminal
  $CONTROL browser type 'cat /tmp/verify-files/notes.txt; stat -c %a /tmp/verify-files/notes.txt'
  $CONTROL browser key Enter
  $CONTROL browser wait-text '@terminal .xterm-rows' 'three'
  $CONTROL browser wait-text '@terminal .xterm-rows' '640'
  ```
  The editor shows `Unsaved changes` then `Saved`, reopens with `one\ntwo\nthree\n`, the terminal prints `three`, and the file mode is still `640`.
- **Guard unsaved changes.** Return to the folder, edit, and exercise Keep editing, Discard changes and Save from the leave dialog:
  ```bash
  $CONTROL browser click @server-tabs-files
  $CONTROL browser click @file-back-button
  $CONTROL browser wait-visible '.file-row:has-text("notes.txt")'
  $CONTROL browser click '.file-row:has-text("notes.txt")'
  $CONTROL browser fill @file-editor-input 'draft one'
  $CONTROL browser click @file-back-button
  $CONTROL browser wait-visible @file-unsaved
  $CONTROL browser text @file-unsaved
  $CONTROL browser click @file-unsaved-cancel-button
  $CONTROL browser wait-hidden @file-unsaved
  $CONTROL browser value @file-editor-input
  $CONTROL browser click @file-back-button
  $CONTROL browser click @file-unsaved-discard-button
  $CONTROL browser wait-hidden @file-reader
  $CONTROL browser click '.file-row:has-text("notes.txt")'
  $CONTROL browser value @file-editor-input
  $CONTROL browser fill @file-editor-input 'saved from guard'
  $CONTROL browser click @file-back-button
  $CONTROL browser click @file-unsaved-confirm-button
  $CONTROL browser wait-hidden @file-reader
  $CONTROL browser click '.file-row:has-text("notes.txt")'
  $CONTROL browser value @file-editor-input
  ```
  Keep editing retains `draft one`, Discard changes reopens the saved text, and Save closes the reader and keeps `saved from guard`.
- **Resolve a server conflict.** Change the file in the terminal while editing, first keep editing and overwrite, then reload the newer server copy:
  ```bash
  $CONTROL browser fill @file-editor-input 'local one'
  $CONTROL browser click @server-tabs-terminal
  $CONTROL browser click @terminal
  $CONTROL browser type 'printf "remote two" > /tmp/verify-files/notes.txt; echo changed-42'
  $CONTROL browser key Enter
  $CONTROL browser wait-text '@terminal .xterm-rows' 'changed-42'
  $CONTROL browser click @server-tabs-files
  $CONTROL browser value @file-editor-input
  $CONTROL browser click @file-save-button
  $CONTROL browser wait-visible @file-conflict
  $CONTROL browser text @file-conflict
  $CONTROL browser click @file-conflict-cancel-button
  $CONTROL browser wait-hidden @file-conflict
  $CONTROL browser value @file-editor-input
  $CONTROL browser wait-text @file-status 'Unsaved changes'
  $CONTROL browser click @file-save-button
  $CONTROL browser click @file-conflict-confirm-button
  $CONTROL browser wait-hidden @file-conflict
  $CONTROL browser wait-text @file-status Saved
  $CONTROL browser click @server-tabs-terminal
  $CONTROL browser click @terminal
  $CONTROL browser type 'cat /tmp/verify-files/notes.txt; echo done-2'
  $CONTROL browser key Enter
  $CONTROL browser wait-text '@terminal .xterm-rows' 'local one'
  $CONTROL browser click @server-tabs-files
  $CONTROL browser fill @file-editor-input 'local two'
  $CONTROL browser click @server-tabs-terminal
  $CONTROL browser click @terminal
  $CONTROL browser type 'printf "remote three" > /tmp/verify-files/notes.txt; echo changed-3'
  $CONTROL browser key Enter
  $CONTROL browser wait-text '@terminal .xterm-rows' 'changed-3'
  $CONTROL browser click @server-tabs-files
  $CONTROL browser click @file-save-button
  $CONTROL browser wait-visible @file-conflict
  $CONTROL browser click @file-conflict-reload-button
  $CONTROL browser wait-hidden @file-conflict
  $CONTROL browser value @file-editor-input
  $CONTROL browser wait-text @file-status Saved
  $CONTROL browser click @file-back-button
  $CONTROL browser wait-visible '.file-row:has-text("notes.txt")'
  ```
  Keep editing keeps the draft, Overwrite replaces the server copy with `local one`, and Reload discards the draft for `remote three`.
- **Create, rename, delete and keyboard shortcuts.** In `/tmp/verify-files`, make a file, refuse a taken rename, rename and delete:
  ```bash
  $CONTROL browser click @files-new-file-button
  $CONTROL browser wait-visible @files-new-file
  $CONTROL browser fill @files-new-file-name-input fresh.txt
  $CONTROL browser press @files-new-file-name-input Enter
  $CONTROL browser wait-visible '.file-row:has-text("fresh.txt")'
  $CONTROL browser rightclick '.file-row:has-text("notes.txt")'
  $CONTROL browser click @files-menu-rename-button
  $CONTROL browser fill @files-rename-name-input fresh.txt
  $CONTROL browser press @files-rename-name-input Enter
  $CONTROL browser wait-text @files-rename-error 'fresh.txt already exists here'
  $CONTROL browser fill @files-rename-name-input renamed.txt
  $CONTROL browser press @files-rename-name-input Enter
  $CONTROL browser wait-visible '.file-row:has-text("renamed.txt")'
  $CONTROL browser click @files-new-folder-button
  $CONTROL browser wait-visible @files-new-folder
  $CONTROL browser fill @files-new-folder-name-input made
  $CONTROL browser press @files-new-folder-name-input Enter
  $CONTROL browser wait-visible '.file-row:has-text("made")'
  $CONTROL browser rightclick '.file-row:has-text("fresh.txt")'
  $CONTROL browser click @files-menu-delete-button
  $CONTROL browser wait-visible @files-delete
  $CONTROL browser text @files-delete
  $CONTROL browser click @files-delete-confirm-button
  $CONTROL browser wait-text @transfer-bar 'Deleted fresh.txt'
  $CONTROL browser click @transfer-bar-dismiss-button
  $CONTROL browser wait-hidden @transfer-bar
  $CONTROL browser wait-hidden '.file-row:has-text("fresh.txt")'
  $CONTROL browser press '.file-row:has-text("renamed.txt")' F2
  $CONTROL browser wait-visible @files-rename
  $CONTROL browser key Escape
  $CONTROL browser wait-hidden @files-rename
  $CONTROL browser press '.file-row:has-text("renamed.txt")' Delete
  $CONTROL browser wait-visible @files-delete
  $CONTROL browser key Escape
  $CONTROL browser wait-hidden @files-delete
  $CONTROL browser press @files-row-0 Alt+n
  $CONTROL browser wait-visible @files-new-file
  $CONTROL browser key Escape
  $CONTROL browser wait-hidden @files-new-file
  $CONTROL browser press @files-row-0 Alt+Shift+N
  $CONTROL browser wait-visible @files-new-folder
  $CONTROL browser key Escape
  $CONTROL browser wait-hidden @files-new-folder
  ```
  Taken names show under the name field, `fresh.txt` and the rename dialog close or refuse correctly, Delete asks first and the transfer bar shows `Deleted fresh.txt`, and F2, Delete, Alt+N and Alt+Shift+N open the matching dialogs.
- **Read-only, CRLF, binary and large.** Create mixed and CRLF files in the terminal, open them, and open binary and large fixture files:
  ```bash
  $CONTROL browser click @server-tabs-terminal
  $CONTROL browser click @terminal
  $CONTROL browser type 'printf "a\r\nb\n" > /tmp/verify-files/mixed.txt; printf "one\r\ntwo\r\n" > /tmp/verify-files/crlf.txt; echo endings-2'
  $CONTROL browser key Enter
  $CONTROL browser wait-text '@terminal .xterm-rows' 'endings-2'
  $CONTROL browser click @server-tabs-files
  $CONTROL browser click @files-refresh-button
  $CONTROL browser wait-visible '.file-row:has-text("mixed.txt")'
  $CONTROL browser click '.file-row:has-text("mixed.txt")'
  $CONTROL browser wait-visible @file-reader
  $CONTROL browser wait-text @file-status 'Read only'
  $CONTROL browser wait-hidden @file-editor-input
  $CONTROL browser wait-visible @file-content
  $CONTROL browser click @file-back-button
  $CONTROL browser wait-visible '.file-row:has-text("crlf.txt")'
  $CONTROL browser click '.file-row:has-text("crlf.txt")'
  $CONTROL browser wait-visible @file-editor-input
  $CONTROL browser value @file-editor-input
  $CONTROL browser fill @file-editor-input $'one\ntwo\nthree\n'
  $CONTROL browser click @file-save-button
  $CONTROL browser wait-text @file-status Saved
  $CONTROL browser click @server-tabs-terminal
  $CONTROL browser click @terminal
  $CONTROL browser type 'od -An -t x1 /tmp/verify-files/crlf.txt; echo crlf-done-2'
  $CONTROL browser key Enter
  $CONTROL browser wait-text '@terminal .xterm-rows' '0d 0a'
  $CONTROL browser click @server-tabs-files
  $CONTROL browser click @file-back-button
  $CONTROL browser fill @files-path-input /srv/files
  $CONTROL browser press @files-path-input Enter
  $CONTROL browser wait-visible '.file-row:has-text("notes.txt")'
  $CONTROL browser click '.file-row:has-text("archive.bin")'
  $CONTROL browser wait-visible @file-binary
  $CONTROL browser text @file-binary
  $CONTROL browser click @file-back-button
  $CONTROL browser click '.file-row:has-text("over.txt")'
  $CONTROL browser wait-visible @file-large
  $CONTROL browser text @file-large
  $CONTROL browser click @file-back-button
  ```
  `mixed.txt` opens with status `Read only` and no editable box. `crlf.txt` shows two LF lines in the editor and writes `0d 0a` CRLF bytes after save. `archive.bin` shows `This is not a text file` and its size, and `over.txt` shows `This file is too large to show here`.

Proof for this feature: capture the folder list, the unsaved editor and the saved editor. Keep the terminal read-back of the saved bytes and mode alongside them. Save artifacts under `/tmp/opencode/remote-ssh-verify/artifacts/files-and-editing/`.

## Gotchas

- The fixture `/srv/files` is reused by other recipes and tests. Create and edit your own files under `/tmp/verify-files` or another unique folder; leave `/srv/files` unchanged.
- The Files tab stays mounted while you switch to Terminal. Coming back keeps the open reader, folder and draft; reloading or reconnecting changes the state.
- Pressing Ctrl+S while focus is outside the editor does not save. Click or focus `@file-editor-input` first, or click `@file-save-button`.
- `fill` replaces the complete editor value. Include a trailing newline when testing byte counts or line endings.
- The conflict dialog has three actions: Keep editing is Cancel, Overwrite is Confirm, and Reload is the extra action. Save does not silently overwrite the server copy.
- The file filter covers only loaded rows. `/srv/many` has 5001 items, so only the first 5000 are listed and the filter cannot find item 5001.
- Alt+N and Alt+Shift+N do nothing while a text field, menu or file dialog has focus. Close dialogs with Escape before trying the shortcut again.
- A download from the reader or row menu writes to the local computer under `serviceHome`, not the remote server. See the Transfers feature for that flow.
- The repo's `tests/ui/keyboard.spec.ts` covers the longer keyboard-only path through folders, rows, menus and dialogs.
