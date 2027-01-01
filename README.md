# Remote SSH for OpenChamber

An OpenChamber extension that adds an SSH terminal and file browser to the right-hand panel and to the OpenChamber phone app. Save a server once, then run commands and manage files on it over the same connection.

![Servers, a terminal and files in the right-hand panel](docs/images/overview.png)

## Requirements

- OpenChamber 2.12.0 or later
- Linux
- `libsecret-tools` to save passwords and passphrases: `sudo apt install libsecret-tools`. Without it, the password or passphrase is asked for on each connection.
- For SSH agent sign-in, a running SSH agent with your key loaded.

## Install

1. Run `bun install` and `bun run build` in this folder.
2. In OpenChamber, open Settings, then Extensions, and add this folder.
3. Allow the local service when asked. It makes the SSH connections and runs on the computer that runs OpenChamber.

## What it does

| Area | What you can do |
| --- | --- |
| Servers | Add, edit, group and remove saved servers. Sign in with a key file (OpenSSH, PEM, PuTTY `.ppk`, or a `.pub` path that finds its private key), a password, or a key held in your SSH agent. Keys in `~/.ssh` are listed, and the folder button beside Private key browses files on the computer that runs OpenChamber. Connect through another saved server as a jump host. Hosts from `~/.ssh/config` are suggested while you type. A server can be shown in one project or in All projects. |
| Connection test | Test the host, sign-in and key from the form, and pick a remote folder, before saving. A new host asks you to trust its fingerprint before any password is sent. |
| Terminal | Open a full interactive shell in the server's folder. It keeps running when you leave the panel or reload the window. Ctrl+F searches the scrollback. Zoom, clear or save the scrollback. Lost connections retry automatically, and the open server, tab and folder come back after a restart. |
| Overview | See server uptime, load average with the CPU core count, RAM use and available memory, disk total with a per-filesystem breakdown, listening TCP ports and logged-in terminal sessions on the same connection. Each card explains its numbers. |
| Files | Browse folders, filter by name, edit and save text files, rename, create files and folders, and delete. Bookmark folders and files, and open recent folders from the folder bar. Hidden files are listed, folders first. |
| Transfers | Upload files by button or drag and drop. Download asks where to save, starting in Downloads or the last folder used. |

## Use

### Phone app

Remote SSH opens in the OpenChamber phone app as a workspace tab. The panel lays out for a phone width and touch:

- Rows open their menu on a long press, and the row's menu button also works. Menus and dialogs stay inside the screen.
- The terminal has a row of touch keys under its toolbar: Esc, Tab, Ctrl, and the four arrow keys. Tap Ctrl, then type a letter, to send Ctrl with it (for example Ctrl then C stops a running command). Search opens from the toolbar button.
- Upload picks files from the phone. Download still saves on the computer that runs OpenChamber, in the folder you choose there, and the Save window says so.
- Everything else, including editing, renaming and deleting files, works as on the desktop.

### Add a server

1. Press Add server, or the `+` on a group.
2. Type a host. Matching hosts from `~/.ssh/config` appear. Choosing one fills in the host, port, user and key.
3. Choose Private key, Password or SSH agent. The key list holds the private keys found in `~/.ssh`, including PuTTY `.ppk` keys. A path can be typed, or press the folder button beside Private key to choose any key file on the computer that runs OpenChamber. The Choose a key file window starts in the key's folder, or `~/.ssh` when the field is empty, and has Home, SSH folder, Up, folders and files. The key can be an OpenSSH or PEM private key or a PuTTY `.ppk` key (version 2 or 3, unencrypted or with a passphrase). A public key file in OpenSSH or RFC 4716 format (`.pub`) is accepted too: the form replaces it with the matching private key found in the same folder or `~/.ssh`. The passphrase field appears only when the key has one. SSH agent uses the keys loaded in your SSH agent and asks for no key file or passphrase.
4. To connect through another saved server, choose it in Jump host. Connect to that server once first so its fingerprint is trusted. A server that uses a jump host, or is not trusted yet, is disabled in the list. Jump host is saved with the target server and does not change its own host, sign-in method or folder.
5. Press Test connection to check the values without saving. Compare a new host's fingerprint, then press Trust and test. Saving after a trusted test keeps that fingerprint. If the jump host needs a password or passphrase that is not saved, the test asks for it without saving it.
6. Press the folder button beside Folder on the server to pick a folder. It lists only folders, with Up, Home and Use this folder.
7. Press Save or Save and connect. On the first connection without a test, compare the fingerprint with your hosting provider's and press Trust and connect. Tick Save password to keep the password or passphrase in the system keyring. A jump host's password or passphrase is asked for when needed and is not saved from the target. To save it, connect to the jump server itself.

Mistakes are checked when you press Save and shown under each field.

![Test connection and the Choose a folder window in the Add server form](docs/images/connection.png)

### Terminal

- The terminal is a full shell. `sudo`, `vim`, `htop`, Tab, Esc and Ctrl+C go to the server.
- It opens in the server's folder. If that folder is gone, it opens in the home folder.
- It keeps running when you go back to the server list, switch panels or reload the window. Coming back shows the last output again, up to 10,000 lines.
- A second OpenChamber window shows the same terminal. Its size follows the window you last typed or clicked in.
- Ctrl+Shift+C copies selected text, Ctrl+Shift+V pastes it, and Ctrl+Shift+Up moves focus to the tabs.
- Ctrl+F, or Cmd+F on a Mac, searches the scrollback. Matches are highlighted and counted. Enter and Shift+Enter move between matches, and Escape closes the search bar and returns to the terminal.
- The bar above the terminal saves or clears the scrollback and changes its text size. Ctrl+=, Ctrl+- and Ctrl+0, or Cmd on a Mac, zoom too. The size runs from 8 px to 24 px and new terminals keep the last size.
- The star above the terminal bookmarks the folder the shell is in (bash and fish report it automatically). The bookmark button opens Bookmarks; choosing one clears a half-typed command and runs `cd` to that folder. Add bookmark by path… adds a folder manually. Folder bookmarks are shared with Files; file bookmarks stay in Files.
- Save scrollback writes the output to a new `.log` file in Downloads, or the home folder if Downloads is missing. The name includes the server and the time. An existing file is never replaced.
- Clear scrollback clears the scrollback and screen, leaving the current line. The shell keeps running.
- The Overview tab explains each reading: the three load values are the last 1, 5 and 15 minutes compared with the CPU core count, RAM shows percent used with used and available memory, disk space shows the total for mounted filesystems with a breakdown per filesystem, ports show a count, and users show their terminal session. Disk totals do not include unmounted disks or swap. It refreshes while shown and has a Refresh button.
- When the connection drops, the screen stays readable and the tab shows Reconnecting. It retries automatically with growing delays and Stop cancels the retries. A successful retry starts a fresh session in the server's folder; programs from the old session do not come back.
- OpenChamber remembers the open server, tab and Files folder. Reloading or restarting OpenChamber opens them again and reconnects if the server was connected.

### Files

- Files starts in the server's folder. Type a path to move, or open folders and files in the list. Folders come first, then files, both by name. Hidden files are listed.
- Press a text file up to 1 MB to edit it, with line numbers. Larger or non-text files show their size and a Download action.
- The star in the folder bar bookmarks the folder shown, and a folder or file row's menu bookmarks that item. The bookmark button opens Places with Bookmarks and the last 8 Recent folders. Folder bookmarks also appear in the terminal's Bookmarks menu; file bookmarks stay in Files.
- Press Save or Ctrl+S, Cmd+S on a Mac, to write changes back. Save is off until something changes. The new file replaces the old one in one step and keeps its permissions, its CRLF or LF line endings, and a UTF-8 BOM. Mixed line endings and old Mac line endings open read-only, because saving would change lines you did not touch.
- If the file changed on the server since you opened it, Save does not overwrite it silently. Reload discards your changes and opens the newer copy, Overwrite replaces the server copy with yours, or Keep editing leaves both alone. A file deleted on the server is not recreated.
- Leaving the file, the server, disconnecting, reconnecting, removing the server or closing the window with unsaved changes asks first.
- Saving waits while an upload, download or delete runs.
- Type in Filter files to show names that contain the text, ignoring case. Clear it with the button, Escape, or by opening another folder.
- Alt+N, or Option+N on a Mac, opens New file. Alt+Shift+N opens New folder. Neither runs while typing in a field or while a window is open.
- The row menu has Rename, Copy path and Delete from server. Files also have Edit and Download. Folders have Open.
- Upload files with the button above the list, or drop them on it. A file with the same name is replaced only after you agree.
- Download asks where to save each time. It starts in Downloads, then at the last folder you used, and can create a new folder there.
- A new download gets the permissions the file has on the server, so a private file stays private. You can always read and write it.
- In the file list, the arrow keys move, Enter opens, F2 renames, Delete deletes and Shift+F10 opens the menu.
- New file creates an empty file in the shown folder. Rename, New file and New folder refuse a name that is already taken.
- Delete cannot be undone, because the server has no trash. A folder is deleted with everything in it. A link is deleted without touching what it points to.

![A file row menu and a text file open in the reader](docs/images/files.png)

### Manage servers

- Edit opens the same form. Changes apply from the next connection. A new host or port asks for trust again. A new host, port or user also forgets the saved password.
- Copy SSH command copies an `ssh` command with the user, host, port and key path. It never includes a password. When the server has a jump host, it adds `-J <jump-user>@<jump-host>[:<jump-port>]` and no jump key or password. It refuses unsafe user or host details and copies nothing. For a `.ppk` key it copies nothing and says OpenSSH cannot read a PPK key, because `ssh -i` needs an OpenSSH or PEM key. A `.pub` path was already saved as its matching private key path.
- Disconnect asks first only while a file is being moved.
- Remove closes the connection and deletes the entry, its fingerprint and any saved password. The key file and the server are not touched. Removing a server that another server uses as its jump host is refused until that server chooses another Jump host or None.

## Roadmap

This release is manual only: the extension gives agents no tools and sends nothing to a chat. Planned additions, in rough order:

- More than one terminal for a server.
- macOS and Windows.
- Agent access, chosen for each server. A new server starts with Read files allowed, and Ask each time is available.
- Upload and download folders.

Plans only; timing and order may change.

## Where data is kept

- Servers and trusted fingerprints are in `servers.json` in the folder OpenChamber gives the extension, under `~/.config/openchamber/guest-data`.
- Saved passwords and passphrases are in the system keyring, listed as "Remote SSH" with the server's name. Removing a server deletes its entry. Removing the whole extension does not, so remove your servers first.
- Key files are never copied. `~/.ssh/config` is only read. `~/.ssh/known_hosts` is neither read nor changed.
- A file being uploaded is kept in the extension's folder until the server has it.
- Saved terminal scrollback goes to Downloads, or the home folder if Downloads is missing, and not to the extension's folder.

## Permissions

OpenChamber asks you to allow the extension's local service before it runs. The service runs on the computer that runs OpenChamber. OpenChamber does not limit what an extension's service can do, so it can do anything your user account can.

The service runs these tools:

- `ssh` to read `~/.ssh/config` with `ssh -G`, so suggested hosts match what SSH itself would use.
- `git` to match a repository folder to its project.
- `secret-tool` to read, store and clear saved passwords and passphrases in the system keyring.
- `xdg-user-dir` to find your Downloads folder.

Remote SSH has no analytics and no server of its own. It contacts a server only when you connect or move files.

## Limits

- One jump host for each target, and it must be a saved, trusted server. There are no jump chains. Hosts from `~/.ssh/config` that use `ProxyJump` or `ProxyCommand` are not imported; add the jump server as a saved server instead.
- No second sign-in code.
- PPK keys must be version 2 or 3 with RSA, DSA, ECDSA (P-256, P-384 or P-521) or Ed25519. Ed448 and PPK versions 1 and 4 and later are not supported. A damaged unencrypted PPK is refused; a damaged encrypted PPK cannot be told apart from a wrong passphrase.
- A `.pub` file never signs in by itself. It is resolved to a private key in the same folder first, then `~/.ssh`, by comparing public key bytes. A matching private key that needs its passphrase to show its public half is used only when it has the same name without `.pub`. Files over 1 MiB, folders and non-regular files are skipped. When no private key matches, the field says so and nothing is saved.
- SSH agent sign-in uses the agent named by `SSH_AUTH_SOCK` on Linux and tries its keys in the agent's order. There is no key picker. An agent with many keys can exhaust a server's sign-in attempt limit, and FIDO/U2F security keys are not supported.
- Test connection and Browse folders give up after 8 seconds. A saved password or passphrase that cannot be read in 3 seconds is asked for in the form for that test. A test does not save anything.
- One terminal for each server.
- Automatic reconnect retries 1, 2, 4, 8, 16 and then 30 seconds apart while the network is unavailable. It stops on a changed fingerprint, a needed password or passphrase, a sign-in failure, an edit or Stop. While a file with unsaved changes is open it waits until the file is saved or discarded.
- Overview reads Linux files and commands. A server without them shows Not reported for those fields. Disk totals cover mounted filesystems only; unmounted disks and swap are not included.
- A server stores up to 100 bookmarks and the last 8 recent folders.
- A text file up to 1 MB opens to read and edit. A save that would grow it beyond 1 MB is refused.
- A folder shows its first 5,000 items, and the file filter searches only the items loaded in the list.
- Choose a key file shows up to 1,000 items in a folder and says how many more there are. A local folder that does not answer gives up after a few seconds.
- Folders are not uploaded or downloaded.
- The terminal keeps the last 10,000 lines. Saving scrollback writes those lines to a new file of at most 32 MB in Downloads or the home folder.
- One upload, download, delete or save runs at a time.
- A file whose name is not valid UTF-8 cannot be renamed, deleted or saved from the panel. Use the terminal.
- A dropped connection during an upload or save can leave a hidden file whose name starts with `.remote-ssh-` on the server.
- SFTP cannot hold a folder open against changes. If another program swaps a folder for a link in the moment between the check and a removal, the delete can follow it. Do not delete a folder that another user can write to and might change.
- SFTP cannot compare and replace a file in one atomic step. A save checks the file before and after writing its hidden copy. If another program changes the file in the moment between the last check and the rename, the save can still replace that change. Do not edit a file another user is writing to.
- Unsaved changes stay in the open panel only. The saved session restores the server, tab and folder, not an editor draft. Reloading or leaving the OpenChamber page asks the browser first where it allows that, but switching to another project or closing the panel from the host can discard unsaved changes.
- On the phone, downloading saves on the computer that runs OpenChamber, not on the phone.
- On the phone, copying terminal text still uses Ctrl+Shift+C, which needs a hardware keyboard. There is no touch selection or copy button in the terminal.

## Development

The tests need Docker, Node, `ssh-keygen`, `ssh-agent`, `ssh-add` and Playwright's Chromium (`bunx playwright install chromium`). The PPK test files in `tests/fixtures/keys` were made with puttygen 0.83; running the tests does not need puttygen.

| Command | What it does |
| --- | --- |
| `bun run build` | Writes `panel/main.js`, `panel/xterm.css` and `service/main.js` |
| `bun run test` | Tests the built service against an OpenSSH server in a container |
| `bun run test:ui` | Tests the built panel in a desktop browser and a phone viewport, with a stand-in for OpenChamber |
| `bun run typecheck`, `bun run lint`, `bun run knip` | Static checks |

Licenses of the bundled packages are in [THIRD-PARTY-NOTICES.txt](THIRD-PARTY-NOTICES.txt).
