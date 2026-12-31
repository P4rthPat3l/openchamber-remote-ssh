# Terminal

Terminal opens an interactive shell on a saved server in its configured folder. The session keeps running while you leave the server view or reload the panel, supports scrollback search, zoom, saving and clearing scrollback, and offers touch keys in the phone viewport.

## Sub-features

- `terminal-open` opens a shell on trust and shows the prompt.
- `terminal-command` sends typing, Enter and control keys to the remote shell.
- `terminal-persist` keeps the session and output after leaving the server view and reloading the panel.
- `terminal-search` opens Ctrl+F search, counts matches, moves between matches and returns focus to the shell on Escape.
- `terminal-zoom` changes text size with toolbar buttons and keyboard shortcuts.
- `terminal-save-scrollback` writes the buffer to a private `.log` file on the local computer.
- `terminal-clear` clears the screen locally while the shell keeps running.
- `terminal-exit-reconnect` shows Session ended after `exit` and starts a fresh shell on Connect.
- `terminal-phone-keys` shows the touch key row and Search button in the phone viewport, and Ctrl latches for the next key.

## How to get to it (user POV)

- Choose a saved server row, or choose `Save and connect` in Add server, then trust the host.
- Choose the Terminal tab in the server view.
- Use the toolbar buttons above the terminal for Search, Save scrollback, Clear scrollback and zoom.
- Press Ctrl+F to search, Escape to close search, Ctrl+=/Ctrl+-/Ctrl+0 to zoom, and Ctrl+Shift+Up to move focus to the tabs.
- In the phone viewport, tap the touch keys below the terminal toolbar.

## Driving it with control-remote-ssh

Preconditions:

- Run from the repository root with `CONTROL=.agents/skills/verify-remote-ssh/control`, `PORT=$($CONTROL info port)` and `KEY=$($CONTROL info keyPath)`.
- Start from a fresh launch with `EV=$($CONTROL info evidenceDir)/terminal`. Create it before redirecting shell output: `mkdir -p "$EV"`.
- The following block creates a connected key server named `term` and leaves its terminal open:
  ```bash
  $CONTROL browser click @servers-add-button
  $CONTROL browser fill @server-form-host-input 127.0.0.1
  $CONTROL browser fill @server-form-port-input "$PORT"
  $CONTROL browser fill @server-form-user-input deploy
  $CONTROL browser fill @server-form-keyPath-input "$KEY"
  $CONTROL browser fill @server-form-name-input term
  $CONTROL browser click @server-form-save-connect-button
  $CONTROL browser wait-visible @server-trust
  $CONTROL browser click @server-trust-confirm-button
  $CONTROL browser wait-text @server-status Connected
  $CONTROL browser wait-text '@terminal .xterm-rows' '$'
  ```

- **Run a command and capture output.** Focus the terminal, type a command and press Enter:
  ```bash
  $CONTROL browser click @terminal
  $CONTROL browser type 'echo terminal-$((40+2))'
  $CONTROL browser key Enter
  $CONTROL browser wait-text '@terminal .xterm-rows' 'terminal-42'
  $CONTROL browser text '@terminal .xterm-rows' > "$EV/01-command-output.txt"
  $CONTROL browser screenshot "$EV/01-command-output.png"
  $CONTROL browser aria "$EV/01-command-output.aria.txt"
  ```
  The terminal shows `terminal-42`.
- **Leave the server and return.** Go back to the list, open the server row again and confirm the output remains:
  ```bash
  $CONTROL browser click @server-back-button
  $CONTROL browser wait-visible @servers
  $CONTROL browser click '.server-open:has-text("term")'
  $CONTROL browser wait-text @server-status Connected
  $CONTROL browser wait-text '@terminal .xterm-rows' 'terminal-42'
  ```
  The same session and output return.
- **Reload the panel.** Reload while the server is connected:
  ```bash
  $CONTROL browser reload
  $CONTROL browser wait-text @server-status Connected
  $CONTROL browser wait-text '@terminal .xterm-rows' 'terminal-42'
  ```
  The connected server reopens with the same output and the shell is not re-entered with old input.
- **Search the scrollback.** Fill the scrollback with numbered lines, open search, step matches and return to the shell:
  ```bash
  $CONTROL browser click @terminal
  $CONTROL browser type 'for i in $(seq 1 60); do echo "row $i needle-$((i%2))"; done; echo done-2'
  $CONTROL browser key Enter
  $CONTROL browser wait-text '@terminal .xterm-rows' 'done-2'
  $CONTROL browser key Control+F
  $CONTROL browser wait-visible @terminal-search
  $CONTROL browser fill @terminal-search-input needle-1
  $CONTROL browser wait-text @terminal-search-count '1 of 30'
  $CONTROL browser key Enter
  $CONTROL browser wait-text @terminal-search-count '2 of 30'
  $CONTROL browser key Shift+Enter
  $CONTROL browser wait-text @terminal-search-count '1 of 30'
  $CONTROL browser fill @terminal-search-input not-there
  $CONTROL browser wait-text @terminal-search-count 'No matches'
  $CONTROL browser key Escape
  $CONTROL browser wait-hidden @terminal-search
  $CONTROL browser type 'echo after-$((2+2))'
  $CONTROL browser key Enter
  $CONTROL browser wait-text '@terminal .xterm-rows' 'after-4'
  ```
  The match count moves between matches, reports `No matches`, and typing works in the shell after Escape.
- **Zoom the text.** Use toolbar buttons and Ctrl+0:
  ```bash
  $CONTROL browser click @terminal-zoom-in-button
  $CONTROL browser wait-text @terminal-zoom '13px'
  $CONTROL browser click @terminal-zoom-out-button
  $CONTROL browser wait-text @terminal-zoom '12px'
  $CONTROL browser key Control+0
  $CONTROL browser wait-text @terminal-zoom '12px'
  ```
  The zoom label changes and resets to `12px`.
- **Save and clear scrollback.** Print a marker, save the scrollback, check the local file, then clear:
  ```bash
  $CONTROL browser click @terminal
  $CONTROL browser type 'echo kept-$((1+1)); printf "log line\\n"; echo tail-6'
  $CONTROL browser key Enter
  $CONTROL browser wait-text '@terminal .xterm-rows' 'kept-2'
  $CONTROL browser click @terminal-save-button
  $CONTROL browser wait-toast 'Saved scrollback to ~/'
  SERVICE_HOME=$($CONTROL info serviceHome)
  ls "$SERVICE_HOME"/remote-ssh-term-*.log
  grep -q 'kept-2' "$SERVICE_HOME"/remote-ssh-term-*.log && echo scrollback-saved
  $CONTROL browser click @terminal-clear-button
  $CONTROL browser wait-no-text '@terminal .xterm-rows' 'kept-2'
  $CONTROL browser click @terminal
  $CONTROL browser type 'echo after-$((2+3))'
  $CONTROL browser key Enter
  $CONTROL browser wait-text '@terminal .xterm-rows' 'after-5'
  ```
  A private `.log` file appears under `serviceHome` (or its `Downloads` folder if that exists) and contains `kept-2`. The screen no longer shows `kept-2` but the shell runs the next command.
- **Send Tab, Ctrl+C and Ctrl+Shift+Up.** Check that shell control keys and tab focus still work:
  ```bash
  $CONTROL browser click @terminal
  $CONTROL browser type 'echo co'
  $CONTROL browser key Tab
  $CONTROL browser type 'pied-text'
  $CONTROL browser key Enter
  $CONTROL browser wait-text '@terminal .xterm-rows' 'copied-text'
  $CONTROL browser type 'sleep 5'
  $CONTROL browser key Enter
  sleep 0.3
  $CONTROL browser key Control+c
  $CONTROL browser wait-text '@terminal .xterm-rows' '^C'
  $CONTROL browser key Control+Shift+ArrowUp
  $CONTROL browser eval 'document.activeElement?.dataset.testid'
  ```
  Tab reaches the shell, Ctrl+C shows `^C`, and focus moves to `server-tabs-terminal`.
- **Exit and reconnect.** End the shell and reconnect:
  ```bash
  $CONTROL browser click @terminal
  $CONTROL browser type exit
  $CONTROL browser key Enter
  $CONTROL browser wait-visible @server-ended
  $CONTROL browser wait-text @server-ended 'Session ended'
  $CONTROL browser click @server-reconnect-button
  $CONTROL browser wait-text @server-status Connected
  $CONTROL browser wait-no-text '@terminal .xterm-rows' 'copied-text'
  $CONTROL browser click @terminal
  $CONTROL browser type 'echo fresh-$((1+1))'
  $CONTROL browser key Enter
  $CONTROL browser wait-text '@terminal .xterm-rows' 'fresh-2'
  ```
  The old scrollback is gone and a new shell answers.
- **Phone viewport touch keys.** Switch to the phone session, open the still-connected server and use Ctrl then C:
  ```bash
  $CONTROL browser device phone
  $CONTROL browser goto /
  $CONTROL browser wait-text @server-status Connected
  $CONTROL browser wait-visible @terminal-key-escape-button
  $CONTROL browser wait-visible @terminal-search-open-button
  $CONTROL browser click @terminal
  $CONTROL browser type 'echo phone-$((40+2))'
  $CONTROL browser key Enter
  $CONTROL browser wait-text '@terminal .xterm-rows' 'phone-42'
  $CONTROL browser type 'sleep 5'
  $CONTROL browser key Enter
  sleep 0.3
  $CONTROL browser click @terminal-key-ctrl-button
  $CONTROL browser attr @terminal-key-ctrl-button aria-pressed
  $CONTROL browser key c
  $CONTROL browser wait-text '@terminal .xterm-rows' '^C'
  $CONTROL browser attr @terminal-key-ctrl-button aria-pressed
  $CONTROL browser click @terminal-search-open-button
  $CONTROL browser wait-visible @terminal-search
  $CONTROL browser click @terminal-search-close-button
  $CONTROL browser wait-hidden @terminal-search
  $CONTROL browser device desktop
  ```
  The touch keys and Search button are visible, Ctrl marks pressed and clears after the next key, and Ctrl+C stops `sleep`.

Proof for this feature: capture the terminal screenshot after a command and after a scrollback search or save, plus the shell output transcript and the saved local file check. Save artifacts under `/tmp/opencode/remote-ssh-verify/artifacts/terminal/`.

## Gotchas

- The terminal keeps one session per server across panel views and reloads. Restart the instance to get a clean session; reconnecting after `exit` clears the old buffer.
- Type into the terminal after clicking `@terminal` or after Escape from search. Typing into another field goes to that field.
- Scrollback search counts wrapped lines and uses the exact case of the query. Wait for the count label to change before asserting.
- Save scrollback writes to `Downloads` when the isolated service home has that folder, otherwise to the home folder. Both are under `$($CONTROL info serviceHome)`.
- The scrollback filename includes the server name and timestamp, so use a glob when checking the file.
- Clear scrollback is local only. The shell and any running command continue; type a fresh command to prove it.
- The desktop and phone browser contexts share the same service, so a server connected on desktop opens connected on phone. Switching device does not create a second service.
- The phone viewport needs touch emulation for the touch key row and the 16 px root. Use `control browser device phone`; resizing the desktop context is not the phone surface.
- `Ctrl+Shift+C` copy selection is timing-sensitive with CSS-only automation. The repo's `tests/ui/terminal.spec.ts` covers copy and long paste with deterministic selection.
