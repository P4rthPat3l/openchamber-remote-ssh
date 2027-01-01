import type { HostThemeTokens } from '@openchamber/sdk';
import { SearchAddon, type ISearchOptions } from '@xterm/addon-search';
import { FitAddon } from '@xterm/addon-fit';
import { Terminal, type ITheme } from '@xterm/xterm';
import { RiArrowDownSLine, RiArrowUpSLine, RiBookmarkLine, RiCloseLine, RiDownload2Line, RiEraserLine, RiRefreshLine, RiSearchLine, RiStarFill, RiStarLine, RiZoomInLine, RiZoomOutLine } from '@remixicon/react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { Bookmark, ChangedEvent, ReadAnswer, TerminalLogAnswer } from '../contract.ts';
import { CWD_OSC, quoteShellWord } from '../shell.ts';
import { below, type MenuAt } from './ContextMenu.tsx';
import { IconButton } from './kit.tsx';
import { NameDialog } from './NameDialog.tsx';
import { PlacesMenu } from './PlacesMenu.tsx';
import { copy, messageOf, post, randomId, sendBytes, ServiceFailure, type Host } from './service.ts';

/** Tells this window from others that show the same terminal. */
const viewer = randomId();
// The host refuses a request over 64,000 characters.
const MAX_INPUT = 55_000;
const MAX_COPY = 32_000;
const DEFAULT_FONT_SIZE = 12;
const MIN_FONT_SIZE = 8;
const MAX_FONT_SIZE = 24;
/** Shared by terminals in this panel window, so a new session keeps the last size. */
let savedFontSize = DEFAULT_FONT_SIZE;
const encoder = new TextEncoder();

/** Takes what fits one request, counted as JSON, where a line break is two characters. */
function takeInput(text: string): string {
  let size = Math.min(text.length, MAX_INPUT);
  while (JSON.stringify(text.slice(0, size)).length > MAX_INPUT) size = Math.floor(size / 2);
  // Half of an emoji would arrive as a broken character.
  if (/[\uD800-\uDBFF]/.test(text.charAt(size - 1)) && size > 1) size -= 1;
  return text.slice(0, size);
}

const toTheme = (tokens: HostThemeTokens): ITheme => ({
  background: tokens.background,
  foreground: tokens.foreground,
  cursor: tokens.primary,
  cursorAccent: tokens.background,
  // xterm draws a line in the text colour beside the scrollbar unless told otherwise.
  overviewRulerBorder: tokens.background,
  selectionBackground: tokens.selection,
  black: tokens.muted,
  brightBlack: tokens.muted,
  red: tokens.error,
  brightRed: tokens.error,
  green: tokens.success,
  brightGreen: tokens.success,
  yellow: tokens.warning,
  brightYellow: tokens.warning,
  blue: tokens.info,
  brightBlue: tokens.info,
  magenta: tokens.primary,
  brightMagenta: tokens.primary,
  cyan: tokens.info,
  brightCyan: tokens.info,
  white: tokens.foreground,
  brightWhite: tokens.foreground,
});

const searchOptions = (theme: HostThemeTokens, incremental = false): ISearchOptions => ({
  incremental,
  decorations: {
    // The selection colour is translucent in the host themes, so the text keeps its contrast.
    matchBackground: theme.selection,
    matchOverviewRuler: theme.warning,
    activeMatchBackground: theme.selection,
    activeMatchBorder: theme.primary,
    activeMatchColorOverviewRuler: theme.primary,
  },
});

function resultText(query: string, results?: { resultIndex: number; resultCount: number }): string {
  if (!query || !results) return '';
  if (results.resultCount === 0) return 'No matches';
  return results.resultIndex >= 0 ? `${results.resultIndex + 1} of ${results.resultCount}` : `${results.resultCount} matches`;
}

/** The scrollback and current screen as text, with wrapped rows joined back into lines. */
function scrollbackText(xterm: Terminal): string {
  const buffer = xterm.buffer.active;
  const lines: string[] = [];
  for (let index = 0; index < buffer.length; index += 1) {
    const line = buffer.getLine(index);
    if (!line) continue;
    const text = line.translateToString(true);
    if (line.isWrapped && lines.length > 0) lines[lines.length - 1] += text;
    else lines.push(text);
  }
  while (lines.length > 0 && lines[lines.length - 1] === '') lines.pop();
  return lines.length > 0 ? `${lines.join('\n')}\n` : '';
}

type Props = {
  host: Host;
  serverId: string;
  serverName: string;
  bookmarks: Bookmark[];
  shell: { id: string; end: number };
  theme: HostThemeTokens;
  /** False while another tab covers it. It keeps its size then. */
  isShown: boolean;
  isConnected: boolean;
  /** Tab belongs to the server, so a key of its own leads out of the terminal. */
  onLeave: () => void;
};

export function TerminalView(props: Props) {
  const { host, serverId, theme } = props;
  const shellId = props.shell.id;
  const box = useRef<HTMLDivElement>(null);
  const searchInput = useRef<HTMLInputElement>(null);
  const latest = useRef(props);
  latest.current = props;
  const terminal = useRef<{ xterm: Terminal; readUpTo: (end: number) => void; setFont: (size: number) => void }>(null);
  const search = useRef<SearchAddon>(null);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const isSearchOpenRef = useRef(false);
  isSearchOpenRef.current = isSearchOpen;
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<{ resultIndex: number; resultCount: number }>();
  const [fontSize, setFontSize] = useState(savedFontSize);
  const fontSizeRef = useRef(savedFontSize);
  fontSizeRef.current = fontSize;
  const [isSavingLog, setIsSavingLog] = useState(false);
  const [cwd, setCwd] = useState<string>();
  const [placesAt, setPlacesAt] = useState<Omit<MenuAt, 'items'>>();
  const [closePlaces] = useState(() => () => setPlacesAt(undefined));
  const [isAddingBookmark, setIsAddingBookmark] = useState(false);
  const [isCtrl, setIsCtrl] = useState(false);
  const ctrl = useRef(false);

  const applyFontSize = (next: number) => {
    const size = Math.max(MIN_FONT_SIZE, Math.min(MAX_FONT_SIZE, next));
    savedFontSize = size;
    fontSizeRef.current = size;
    setFontSize(size);
    terminal.current?.setFont(size);
    terminal.current?.xterm.focus();
  };

  useEffect(() => {
    if (!box.current) return;
    setCwd(undefined);
    const xterm = new Terminal({
      theme: toTheme(latest.current.theme),
      fontFamily: latest.current.theme.mono,
      fontSize: savedFontSize,
      lineHeight: 1.3,
      scrollback: 10_000,
      // This is also the width of the scrollbar.
      overviewRuler: { width: 8 },
      // The host's theme can be light, and programs choose their colours for a dark one.
      minimumContrastRatio: 4.5,
      // Search highlights its matches with decorations, which xterm still marks as proposed.
      allowProposedApi: true,
    });
    const fit = new FitAddon();
    xterm.loadAddon(fit);
    const searchAddon = new SearchAddon();
    xterm.loadAddon(searchAddon);
    const stopSearch = searchAddon.onDidChangeResults((answer) => setResults({ resultIndex: answer.resultIndex, resultCount: answer.resultCount }));
    xterm.open(box.current);
    fit.fit();
    const cwdWatch = xterm.parser.registerOscHandler(CWD_OSC, (data) => {
      if (data.startsWith('/')) setCwd(data);
      return true;
    });
    xterm.textarea?.setAttribute('data-testid', 'terminal-input');
    const target = { id: serverId, shell: shellId, viewer };
    let isDisposed = false;

    const report = (error: unknown) => {
      // An ended terminal is shown as such, so a request it did not take needs no message.
      const isEnded = error instanceof ServiceFailure && error.code === 'STALE';
      if (!isDisposed && !isEnded) void host.toast({ kind: 'error', message: messageOf(error) });
    };

    let position = 0;
    let end = 0;
    let isReading = false;
    // What a window showed before this one opened holds queries that were answered then.
    let replayEnd: number | undefined;
    let isReplaying = false;
    const write = (data: string) => new Promise<void>((resolve) => xterm.write(data, resolve));
    const read = async () => {
      if (isReading) return;
      isReading = true;
      try {
        while (!isDisposed && position < end) {
          const { from, data, seen } = await post<ReadAnswer>(host, '/terminal/read', { id: serverId, shell: shellId, after: position });
          if (isDisposed || !data) break;
          if (from !== position) xterm.reset();
          position = from + data.length;
          replayEnd ??= seen;
          const replayed = data.slice(0, Math.max(0, replayEnd - from));
          if (replayed) {
            isReplaying = true;
            await write(replayed);
            isReplaying = false;
          }
          await write(data.slice(replayed.length));
        }
      } catch (error) {
        report(error);
      }
      isReading = false;
    };
    const readUpTo = (next: number) => {
      end = Math.max(end, next);
      void read();
    };
    const stopEvents = host.onServiceEvent(({ topic, data }) => {
      const next = topic === 'changed' ? (data as unknown as ChangedEvent).terminals[serverId] : undefined;
      if (next !== undefined) readUpTo(next);
    });

    let waiting = '';
    let isSending = false;
    const send = async () => {
      if (isSending) return;
      isSending = true;
      try {
        while (waiting) {
          const data = takeInput(waiting);
          waiting = waiting.slice(data.length);
          await post(host, '/terminal/input', { ...target, cols: xterm.cols, rows: xterm.rows, data });
        }
      } catch (error) {
        waiting = '';
        report(error);
      }
      isSending = false;
    };
    xterm.onData((data) => {
      // Without the focus this is an answer to a program's query, which the window with the focus also gives.
      if (isReplaying || !latest.current.isConnected || !document.hasFocus()) return;
      let input = data;
      if (ctrl.current) {
        ctrl.current = false;
        setIsCtrl(false);
        // A latched Ctrl turns the next typed letter into its control code, so Ctrl then C sends Ctrl+C.
        if (/^[a-zA-Z]$/.test(data)) input = String.fromCharCode(data.toUpperCase().charCodeAt(0) - 64);
      }
      waiting += input;
      void send();
    });

    const sendSize = () => {
      if (!latest.current.isConnected) return;
      post(host, '/terminal/size', { ...target, cols: xterm.cols, rows: xterm.rows, isFocused: document.hasFocus() }).catch(report);
    };
    const setFont = (size: number) => {
      xterm.options.fontSize = size;
      fit.fit();
      sendSize();
    };
    let settling: ReturnType<typeof setTimeout>;
    const resizing = new ResizeObserver(() => {
      clearTimeout(settling);
      settling = setTimeout(() => {
        fit.fit();
        sendSize();
      }, 100);
    });
    resizing.observe(box.current);
    xterm.textarea?.addEventListener('focus', sendSize);

    xterm.attachCustomKeyEventHandler((event) => {
      const isShortcut = event.ctrlKey && event.shiftKey;
      const isCommand = event.ctrlKey || event.metaKey;
      if (isCommand && !event.altKey) {
        const isZoomIn = event.code === 'Equal' || event.code === 'NumpadAdd';
        const isZoomOut = !event.shiftKey && (event.code === 'Minus' || event.code === 'NumpadSubtract');
        const isZoomReset = !event.shiftKey && (event.code === 'Digit0' || event.code === 'Numpad0');
        if (isZoomIn || isZoomOut || isZoomReset) {
          event.preventDefault();
          if (event.type === 'keydown') applyFontSize(isZoomIn ? fontSizeRef.current + 1 : isZoomOut ? fontSizeRef.current - 1 : DEFAULT_FONT_SIZE);
          return false;
        }
      }
      if ((event.ctrlKey || event.metaKey) && !event.shiftKey && !event.altKey && event.code === 'KeyF') {
        event.preventDefault();
        if (event.type === 'keydown') {
          if (isSearchOpenRef.current) {
            searchInput.current?.focus();
            searchInput.current?.select();
          } else setIsSearchOpen(true);
        }
        return false;
      }
      if (isShortcut && event.code === 'ArrowUp') {
        if (event.type === 'keydown') latest.current.onLeave();
        event.preventDefault();
        return false;
      }
      if ((isShortcut || event.metaKey) && event.code === 'KeyC') {
        if (event.type === 'keydown') copySelection(host, xterm);
        event.preventDefault();
        return false;
      }
      // The browser pastes. Without this xterm would also send the key.
      return !((isShortcut || event.metaKey) && event.code === 'KeyV');
    });

    terminal.current = { xterm, readUpTo, setFont };
    search.current = searchAddon;
    // A panel that loads by itself leaves the cursor where it is, such as in the chat.
    if (document.hasFocus()) xterm.focus();
    return () => {
      isDisposed = true;
      terminal.current = null;
      search.current = null;
      stopSearch.dispose();
      cwdWatch.dispose();
      clearTimeout(settling);
      resizing.disconnect();
      stopEvents();
      xterm.dispose();
    };
  }, [host, serverId, shellId]);

  useEffect(() => terminal.current?.readUpTo(props.shell.end), [props.shell.end, shellId]);
  useEffect(() => {
    if (props.isShown && document.hasFocus()) terminal.current?.xterm.focus();
  }, [props.isShown]);
  useEffect(() => {
    if (!terminal.current) return;
    terminal.current.xterm.options.theme = toTheme(theme);
    terminal.current.xterm.options.fontFamily = theme.mono;
  }, [theme]);

  useEffect(() => {
    if (!isSearchOpen) return;
    searchInput.current?.focus();
    searchInput.current?.select();
  }, [isSearchOpen]);

  useEffect(() => {
    if (props.isShown) return;
    ctrl.current = false;
    setIsCtrl(false);
  }, [props.isShown]);

  useEffect(() => {
    if (!isSearchOpen) return;
    const current = terminal.current;
    const searchAddon = search.current;
    if (!current || !searchAddon) return;
    if (!query) {
      searchAddon.clearDecorations();
      current.xterm.clearSelection();
      setResults(undefined);
      return;
    }
    searchAddon.findNext(query, searchOptions(latest.current.theme, true));
  }, [isSearchOpen, query]);

  const step = (direction: 'next' | 'previous') => {
    const searchAddon = search.current;
    if (!searchAddon || !query) return;
    const options = searchOptions(latest.current.theme);
    if (direction === 'next') searchAddon.findNext(query, options);
    else searchAddon.findPrevious(query, options);
    searchInput.current?.focus();
  };

  const closeSearch = () => {
    search.current?.clearDecorations();
    terminal.current?.xterm.clearSelection();
    setResults(undefined);
    setIsSearchOpen(false);
    terminal.current?.xterm.focus();
  };

  const clearScrollback = () => {
    const current = terminal.current;
    if (!current) return;
    search.current?.clearDecorations();
    setQuery('');
    setResults(undefined);
    current.xterm.clearSelection();
    current.xterm.clear();
    current.xterm.focus();
  };

  const saveScrollback = async () => {
    const current = terminal.current;
    if (!current || isSavingLog) return;
    const text = scrollbackText(current.xterm);
    if (!text) {
      void host.toast({ kind: 'error', message: 'There is no terminal output to save.' });
      return;
    }
    current.xterm.focus();
    setIsSavingLog(true);
    try {
      const answer = await sendBytes<TerminalLogAnswer>(host, '/terminal/log', { server: latest.current.serverName }, encoder.encode(text));
      await host.toast({ kind: 'success', message: `Saved scrollback to ${answer.folder}/${answer.name}.` });
    } catch (error) {
      await host.toast({ kind: 'error', message: messageOf(error) });
    } finally {
      setIsSavingLog(false);
    }
  };

  const changeBookmark = async (path: string, isOn: boolean) => {
    try {
      await post(host, '/paths/bookmark', { id: serverId, path, kind: 'folder', isOn });
    } catch (error) {
      await host.toast({ kind: 'error', message: messageOf(error) });
    }
  };

  const jumpToFolder = (path: string) => {
    if (!latest.current.isConnected) {
      void host.toast({ kind: 'error', message: 'Connect again first.' });
      return;
    }
    const xterm = terminal.current?.xterm;
    if (!xterm) return;
    xterm.focus();
    xterm.input(`\x05\x15cd ${quoteShellWord(path)}\r`);
  };

  const addBookmark = async (value: string) => {
    const trimmed = value.trim();
    if (!trimmed.startsWith('/')) throw new Error('Enter a full path that starts with /.');
    const path = trimmed.replace(/\/+$/, '') || '/';
    if (path.length > 4096) throw new Error('Enter a path of at most 4096 characters.');
    await post(host, '/paths/bookmark', { id: serverId, path, kind: 'folder', isOn: true });
  };

  const pressKey = (data: string) => {
    const current = terminal.current;
    if (!current || !props.isConnected) return;
    current.xterm.focus();
    current.xterm.input(data);
  };
  const pressArrow = (direction: 'A' | 'B' | 'C' | 'D') => {
    const current = terminal.current;
    if (!current || !props.isConnected) return;
    current.xterm.focus();
    current.xterm.input(`${current.xterm.modes.applicationCursorKeysMode ? '\x1bO' : '\x1b['}${direction}`);
  };
  const toggleCtrl = () => {
    const next = !ctrl.current;
    ctrl.current = next;
    setIsCtrl(next);
    terminal.current?.xterm.focus();
  };
  const openSearch = () => {
    if (isSearchOpen) {
      searchInput.current?.focus();
      searchInput.current?.select();
    } else setIsSearchOpen(true);
  };
  const isCwdBookmarked = cwd !== undefined && props.bookmarks.some((bookmark) => bookmark.path === cwd);

  return (
    <div className="terminal-view">
      <div className="terminal-bar">
        <span className="touch-only">
          <IconButton testId="terminal-search-open-button" label="Search terminal" onClick={openSearch}>
            <RiSearchLine />
          </IconButton>
        </span>
        <IconButton
          testId="terminal-bookmark-folder-button"
          label={isCwdBookmarked ? 'Remove bookmark for this folder' : 'Bookmark this folder'}
          title={cwd ?? 'The shell has not reported its folder.'}
          disabled={cwd === undefined}
          isPressed={isCwdBookmarked}
          onClick={() => cwd && void changeBookmark(cwd, !isCwdBookmarked)}
        >
          {isCwdBookmarked ? <RiStarFill /> : <RiStarLine />}
        </IconButton>
        <IconButton testId="terminal-places-button" label="Bookmarks" onClick={(event) => setPlacesAt(below(event.currentTarget))}>
          <RiBookmarkLine />
        </IconButton>
        <IconButton testId="terminal-save-button" label="Save scrollback" disabled={isSavingLog} onClick={() => void saveScrollback()}>
          <RiDownload2Line />
        </IconButton>
        <IconButton testId="terminal-clear-button" label="Clear scrollback" onClick={clearScrollback}>
          <RiEraserLine />
        </IconButton>
        <span className="terminal-bar-divider" aria-hidden />
        <IconButton testId="terminal-zoom-out-button" label="Smaller terminal text" disabled={fontSize <= MIN_FONT_SIZE} onClick={() => applyFontSize(fontSize - 1)}>
          <RiZoomOutLine />
        </IconButton>
        <span className="terminal-zoom muted" data-testid="terminal-zoom" aria-live="polite">
          {fontSize}px
        </span>
        <IconButton testId="terminal-zoom-in-button" label="Larger terminal text" disabled={fontSize >= MAX_FONT_SIZE} onClick={() => applyFontSize(fontSize + 1)}>
          <RiZoomInLine />
        </IconButton>
        <IconButton testId="terminal-zoom-reset-button" label="Reset terminal text size" onClick={() => applyFontSize(DEFAULT_FONT_SIZE)}>
          <RiRefreshLine />
        </IconButton>
      </div>
      <div className="terminal-keys" role="toolbar" aria-label="Terminal keys">
        <KeyButton testId="terminal-key-escape-button" label="Escape" disabled={!props.isConnected} onClick={() => pressKey('\x1b')}>
          Esc
        </KeyButton>
        <KeyButton testId="terminal-key-tab-button" label="Tab" disabled={!props.isConnected} onClick={() => pressKey('\t')}>
          Tab
        </KeyButton>
        <KeyButton testId="terminal-key-ctrl-button" label="Control" isPressed={isCtrl} disabled={!props.isConnected} onClick={toggleCtrl}>
          Ctrl
        </KeyButton>
        <KeyButton testId="terminal-key-left-button" label="Left arrow" disabled={!props.isConnected} onClick={() => pressArrow('D')}>
          ←
        </KeyButton>
        <KeyButton testId="terminal-key-up-button" label="Up arrow" disabled={!props.isConnected} onClick={() => pressArrow('A')}>
          ↑
        </KeyButton>
        <KeyButton testId="terminal-key-down-button" label="Down arrow" disabled={!props.isConnected} onClick={() => pressArrow('B')}>
          ↓
        </KeyButton>
        <KeyButton testId="terminal-key-right-button" label="Right arrow" disabled={!props.isConnected} onClick={() => pressArrow('C')}>
          →
        </KeyButton>
      </div>
      <div className="terminal-panel">
        <div className="terminal-box" ref={box} data-testid="terminal" />
        {isSearchOpen ? (
          <div className="terminal-search" role="search" data-testid="terminal-search">
            <input
              ref={searchInput}
              className="oc-sdk oc-sdk-input"
              data-testid="terminal-search-input"
              aria-label="Search terminal"
              spellCheck={false}
              autoCapitalize="off"
              autoComplete="off"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => {
                if ((event.ctrlKey || event.metaKey) && !event.shiftKey && !event.altKey && event.code === 'KeyF') {
                  event.preventDefault();
                  event.currentTarget.select();
                } else if (event.key === 'Enter') {
                  event.preventDefault();
                  step(event.shiftKey ? 'previous' : 'next');
                } else if (event.key === 'Escape') {
                  event.preventDefault();
                  closeSearch();
                }
              }}
            />
            <span className="terminal-search-count muted" data-testid="terminal-search-count" aria-live="polite">
              {resultText(query, results)}
            </span>
            <IconButton testId="terminal-search-previous-button" label="Previous match" onClick={() => step('previous')}>
              <RiArrowUpSLine />
            </IconButton>
            <IconButton testId="terminal-search-next-button" label="Next match" onClick={() => step('next')}>
              <RiArrowDownSLine />
            </IconButton>
            <IconButton testId="terminal-search-close-button" label="Close search" onClick={closeSearch}>
              <RiCloseLine />
            </IconButton>
          </div>
        ) : null}
      </div>
      {placesAt ? (
        <PlacesMenu
          at={placesAt}
          bookmarks={props.bookmarks.filter((bookmark) => bookmark.kind === 'folder')}
          label="Bookmarks"
          emptyText="No bookmarks yet."
          testIdPrefix="terminal-places"
          onOpen={(bookmark) => jumpToFolder(bookmark.path)}
          onRemove={(path) => void changeBookmark(path, false)}
          onAdd={() => setIsAddingBookmark(true)}
          onClose={closePlaces}
        />
      ) : null}
      {isAddingBookmark ? (
        <NameDialog
          testId="terminal-bookmark-path"
          title="Add bookmark by path"
          body={`Type the full path of a folder on ${props.serverName}.`}
          label="Path"
          confirmLabel="Add bookmark"
          name=""
          isFolder
          inputTestId="terminal-bookmark-path-input"
          onSubmit={addBookmark}
          onLateFailure={(message) => void host.toast({ kind: 'error', message })}
          onClose={() => setIsAddingBookmark(false)}
        />
      ) : null}
    </div>
  );
}

function KeyButton(props: { testId: string; label: string; isPressed?: boolean; disabled?: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      className="terminal-key"
      data-testid={props.testId}
      aria-label={props.label}
      aria-pressed={props.isPressed}
      disabled={props.disabled}
      onMouseDown={(event) => event.preventDefault()}
      onClick={props.onClick}
    >
      {props.children}
    </button>
  );
}

function copySelection(host: Host, xterm: Terminal) {
  const text = xterm.getSelection();
  if (!text) return;
  if (text.length > MAX_COPY) {
    void host.toast({ kind: 'error', message: `The selection is too long to copy. Select at most ${MAX_COPY.toLocaleString('en')} characters.` });
    return;
  }
  void copy(host, text);
}
