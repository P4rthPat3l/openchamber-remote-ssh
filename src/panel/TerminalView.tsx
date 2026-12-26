import type { HostThemeTokens } from '@openchamber/sdk';
import { FitAddon } from '@xterm/addon-fit';
import { Terminal, type ITheme } from '@xterm/xterm';
import { useEffect, useRef } from 'react';
import type { ChangedEvent, ReadAnswer } from '../contract.ts';
import { copy, messageOf, post, randomId, ServiceFailure, type Host } from './service.ts';

/** Tells this window from others that show the same terminal. */
const viewer = randomId();
// The host refuses a request over 64,000 characters.
const MAX_INPUT = 55_000;
const MAX_COPY = 32_000;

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

type Props = {
  host: Host;
  serverId: string;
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
  const latest = useRef(props);
  latest.current = props;
  const terminal = useRef<{ xterm: Terminal; readUpTo: (end: number) => void }>(null);

  useEffect(() => {
    if (!box.current) return;
    const xterm = new Terminal({
      theme: toTheme(latest.current.theme),
      fontFamily: latest.current.theme.mono,
      fontSize: 12,
      lineHeight: 1.3,
      scrollback: 10_000,
      // This is also the width of the scrollbar.
      overviewRuler: { width: 8 },
      // The host's theme can be light, and programs choose their colours for a dark one.
      minimumContrastRatio: 4.5,
    });
    const fit = new FitAddon();
    xterm.loadAddon(fit);
    xterm.open(box.current);
    fit.fit();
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
      waiting += data;
      void send();
    });

    const sendSize = () => {
      if (!latest.current.isConnected) return;
      post(host, '/terminal/size', { ...target, cols: xterm.cols, rows: xterm.rows, isFocused: document.hasFocus() }).catch(report);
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

    terminal.current = { xterm, readUpTo };
    // A panel that loads by itself leaves the cursor where it is, such as in the chat.
    if (document.hasFocus()) xterm.focus();
    return () => {
      isDisposed = true;
      terminal.current = null;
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

  return <div className="terminal-box" ref={box} data-testid="terminal" />;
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
