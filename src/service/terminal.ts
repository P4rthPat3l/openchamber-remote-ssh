import { randomUUID } from 'node:crypto';
import { StringDecoder } from 'node:string_decoder';
import type { Client, ClientChannel } from 'ssh2';
import type { InputRequest, ReadAnswer, ReadRequest, SizeRequest } from '../contract.ts';
import { CWD_OSC, quoteShellWord } from '../shell.ts';

const KEPT = 1_000_000;
const MAX_ANSWER = 256_000;
const MAX_UNREAD = 500_000;
const READER_GONE = 5000;

export type Shell = {
  id: string;
  channel: ClientChannel;
  /** The latest output. Its first character has the position `start`. */
  text: string;
  start: number;
  readTo: number;
  readAt: number;
  /** The window whose size the shell has. */
  owner: string | null;
  cols: number;
  rows: number;
};

export const endOf = (shell: Shell) => shell.start + shell.text.length;

const bashCwd = String.raw`printf '\033]${CWD_OSC};%s\007' "$PWD"`;
const fishCwd = String.raw`function __openchamber_cwd --on-variable PWD
    printf '\033]${CWD_OSC};%s\007' "$PWD"
end
__openchamber_cwd`;

/** Opens in the folder through the user's own login shell, and in the home folder when it is gone. */
function startCommand(folder: string): string {
  const path = folder.replace(/^~(\/|$)/, '');
  const target = path ? `cd ${quoteShellWord(path.startsWith('/') ? path : `./${path}`)} 2>/dev/null; ` : '';
  const integration = [
    'shell=${SHELL:-/bin/sh}',
    'case "${shell##*/}" in',
    `  bash|sh) exec env PROMPT_COMMAND=${quoteShellWord(bashCwd)} "$shell" -l ;;`,
    `  fish) exec "$shell" -l --init-command=${quoteShellWord(fishCwd)} ;;`,
    '  *) exec "$shell" -l ;;',
    'esac',
  ].join('\n');
  return `${target}exec sh -c ${quoteShellWord(integration)}`;
}

export async function openShell(client: Client, folder: string, onOutput: (shell: Shell) => void, signal?: AbortSignal): Promise<Shell> {
  const pty = { term: 'xterm-256color', cols: 80, rows: 24 };
  const command = startCommand(folder);
  const channel = await new Promise<ClientChannel>((resolve, reject) => {
    if (signal?.aborted) return reject(new Error('The connection was cancelled.'));
    let isDone = false;
    const done = (error: Error | undefined, opened: ClientChannel) => {
      if (isDone) {
        if (opened) opened.close();
        return;
      }
      isDone = true;
      signal?.removeEventListener('abort', onAbort);
      if (error) reject(error);
      else resolve(opened);
    };
    const onAbort = () => {
      if (isDone) return;
      isDone = true;
      signal?.removeEventListener('abort', onAbort);
      reject(new Error('The connection was cancelled.'));
    };
    signal?.addEventListener('abort', onAbort, { once: true });
    client.exec(command, { pty }, done);
  });
  const shell: Shell = { id: randomUUID(), channel, text: '', start: 0, readTo: 0, readAt: 0, owner: null, cols: pty.cols, rows: pty.rows };
  const decoder = new StringDecoder('utf8');
  channel.on('data', (data: Buffer) => {
    shell.text += decoder.write(data);
    if (shell.text.length > 2 * KEPT) {
      const cut = shell.text.length - KEPT;
      shell.text = shell.text.slice(cut);
      shell.start += cut;
    }
    holdBack(shell);
    onOutput(shell);
  });
  return shell;
}

/** Slows a flood down to what the window can draw. Without a window reading, nothing is held back and old output is cut. */
function holdBack(shell: Shell) {
  if (shell.channel.isPaused() || endOf(shell) - shell.readTo < MAX_UNREAD || Date.now() - shell.readAt > READER_GONE) return;
  shell.channel.pause();
  const timer = setInterval(() => {
    const isCaughtUp = endOf(shell) - shell.readTo < MAX_UNREAD / 2;
    if (!isCaughtUp && Date.now() - shell.readAt < READER_GONE) return;
    clearInterval(timer);
    shell.channel.resume();
  }, 10);
}

export function readShell(shell: Shell, { after }: ReadRequest): ReadAnswer {
  const from = Math.max(after, shell.start);
  const data = shell.text.slice(from - shell.start, from - shell.start + MAX_ANSWER);
  const seen = shell.readTo;
  shell.readTo = Math.max(seen, from + data.length);
  shell.readAt = Date.now();
  return { from, data, seen };
}

export function writeShell(shell: Shell, request: InputRequest): void {
  resizeShell(shell, { ...request, isFocused: true });
  shell.channel.write(request.data);
}

/** The window last typed or clicked in sets the size. Another one cannot take it by being resized. */
export function resizeShell(shell: Shell, { viewer, cols, rows, isFocused }: Omit<SizeRequest, 'id' | 'shell'>): void {
  if (!isFocused && shell.owner !== null && shell.owner !== viewer) return;
  shell.owner = viewer;
  if (shell.cols === cols && shell.rows === rows) return;
  shell.cols = cols;
  shell.rows = rows;
  shell.channel.setWindow(rows, cols, 0, 0);
}
