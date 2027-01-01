import { mkdir, readdir, rm, stat, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import type { LocalAnswer, LocalFileEntry, LocalFilesAnswer, LocalFolderRequest, TerminalLogAnswer } from '../contract.ts';
import { runCommand } from './command.ts';
import { messageOf, ServiceError } from './errors.ts';
import { expandHome, shortenHome } from './ssh-config.ts';
import { readLastFolder } from './store.ts';

const MAX_LOG = 32 * 1024 * 1024;
const MAX_LOCAL_FILES = 1000;

const names = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

export const isFolder = (path: string) => stat(path).then((stats) => stats.isDirectory(), () => false);

/** A network drive that is gone may never answer, and the host stops the service after 20 seconds. */
export function inTime<Value>(folder: string, work: Promise<Value>, limit = 4000): Promise<Value> {
  const late = new Promise<never>((_resolve, reject) => setTimeout(reject, limit, new ServiceError('TIMEOUT', `${folder} on this computer does not answer.`)).unref());
  return Promise.race([work, late]);
}

async function downloadsFolder(): Promise<string> {
  const home = homedir();
  const chosen = await runCommand('xdg-user-dir', ['DOWNLOAD'], { timeout: 3000 }).then((output) => output.trim(), () => '');
  // It answers the home folder when none is set.
  if (chosen && chosen !== home && (await answersAsFolder(chosen))) return chosen;
  const usual = join(home, 'Downloads');
  return (await answersAsFolder(usual)) ? usual : home;
}

const answersAsFolder = (path: string) => inTime(path, isFolder(path), 2000).catch(() => false);

/** Creates one folder. Nothing that is there already is touched. */
export async function addFolder({ folder, name }: LocalFolderRequest): Promise<void> {
  await inTime(
    folder,
    mkdir(join(folder, name)).catch((error) => {
      if (error.code === 'EEXIST') throw new ServiceError('EXISTS', `${name} already exists here. Choose another name.`);
      if (error.code === 'ENOENT') throw new ServiceError('FAILED', `There is no folder at ${folder}.`);
      if (error.code === 'EACCES' || error.code === 'EPERM' || error.code === 'EROFS') throw new ServiceError('FAILED', `You are not allowed to create a folder in ${folder}.`);
      throw new ServiceError('FAILED', `Could not create ${name} in ${folder}. ${messageOf(error)}`);
    }),
  );
}

const slug = (name: string) =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40) || 'server';

function stamp(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}-${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`;
}

/** Saves terminal scrollback to Downloads, or the home folder, without replacing a file that is there. */
export async function saveTerminalLog(server: string, bytes: Buffer): Promise<TerminalLogAnswer> {
  if (bytes.length > MAX_LOG) throw new ServiceError('FAILED', 'The terminal output is larger than 32 MB, so it was not saved.');
  const folder = await downloadsFolder();
  const base = `remote-ssh-${slug(server)}-${stamp(new Date())}`;
  const codeOf = (error: unknown) => (error instanceof Error && 'code' in error ? error.code : undefined);
  for (let attempt = 0; attempt < 100; attempt += 1) {
    const name = attempt === 0 ? `${base}.log` : `${base}-${attempt + 1}.log`;
    const path = join(folder, name);
    try {
      await inTime(path, writeFile(path, bytes, { flag: 'wx', mode: 0o600 }));
      return { folder: folder === homedir() ? '~' : shortenHome(folder), name };
    } catch (error) {
      const code = codeOf(error);
      if (code === 'EEXIST') continue;
      await rm(path, { force: true }).catch(() => {});
      if (code === 'ENOSPC' || code === 'EDQUOT') throw new ServiceError('FAILED', 'The disk of this computer is full, so the log was not saved.');
      if (code === 'EACCES' || code === 'EPERM' || code === 'EROFS') throw new ServiceError('FAILED', `You are not allowed to save in ${shortenHome(folder)}.`);
      if (error instanceof ServiceError) throw error;
      throw new ServiceError('FAILED', `Could not save ${name} in ${shortenHome(folder)}. ${messageOf(error)}`);
    }
  }
  throw new ServiceError('FAILED', `Could not find a free name for the log in ${shortenHome(folder)}.`);
}

/** The folders of one folder on this computer. Null is where the last download went, or Downloads. */
export async function listLocal(asked: string | null): Promise<LocalAnswer> {
  const downloads = await downloadsFolder();
  const last = readLastFolder();
  const folder = asked ?? (last && (await answersAsFolder(last)) ? last : downloads);
  const entries = await inTime(
    folder,
    readdir(folder, { withFileTypes: true }).catch((error) => {
      throw new ServiceError('FAILED', error.code === 'EACCES' ? `You are not allowed to open ${folder}.` : `There is no folder at ${folder}.`);
    }),
  );
  const folders = await Promise.all(
    entries
      .filter((entry) => !entry.name.startsWith('.'))
      .map(async (entry) => {
        const path = join(folder, entry.name);
        const isShown = entry.isDirectory() || (entry.isSymbolicLink() && (await answersAsFolder(path)));
        return isShown ? entry.name : null;
      }),
  );
  return { folder, folders: folders.filter((name) => name !== null).toSorted(names.compare), downloads, home: homedir() };
}

async function pathKind(path: string): Promise<'folder' | 'file' | null> {
  const stats = await inTime(path, stat(path), 2000).catch((error) => {
    if (error instanceof ServiceError) throw error;
    return null;
  });
  if (stats?.isDirectory()) return 'folder';
  return stats?.isFile() ? 'file' : null;
}

async function chooseLocalFolder(asked: string | null, home: string, fallback: string): Promise<{ folder: string; selected: string | null }> {
  const trimmed = asked?.trim() ?? '';
  if (!trimmed) return { folder: fallback, selected: null };
  const full = trimmed === '~' ? home : resolve(expandHome(trimmed));
  const kind = await pathKind(full);
  if (kind === 'folder') return { folder: full, selected: null };
  if (kind === 'file') return { folder: dirname(full), selected: basename(full) };
  const parent = dirname(full);
  if (parent !== full && (await answersAsFolder(parent))) return { folder: parent, selected: null };
  return { folder: fallback, selected: null };
}

/** Lists folders and files on this computer for choosing a key. Hidden entries are included. */
export async function listLocalFiles(asked: string | null): Promise<LocalFilesAnswer> {
  const home = homedir();
  const sshPath = join(home, '.ssh');
  const sshFolder = (await answersAsFolder(sshPath)) ? sshPath : null;
  const { folder, selected: requested } = await chooseLocalFolder(asked, home, sshFolder ?? home);
  const entries = await inTime(
    folder,
    readdir(folder, { withFileTypes: true }).catch((error) => {
      if (error.code === 'EACCES' || error.code === 'EPERM') throw new ServiceError('FAILED', `You are not allowed to open ${folder}.`);
      if (error.code === 'ENOENT' || error.code === 'ENOTDIR') throw new ServiceError('FAILED', `There is no folder at ${folder}.`);
      throw new ServiceError('FAILED', `Could not open ${folder}. ${messageOf(error)}`);
    }),
  );
  const files: LocalFileEntry[] = [];
  const links: string[] = [];
  for (const entry of entries) {
    if (entry.isDirectory()) files.push({ name: entry.name, kind: 'folder' });
    else if (entry.isFile()) files.push({ name: entry.name, kind: 'file' });
    else if (entry.isSymbolicLink()) links.push(entry.name);
  }
  const linked = await Promise.all(
    links.map(async (name): Promise<LocalFileEntry | null> => {
      const path = join(folder, name);
      const kind = await inTime(path, stat(path), 1500)
        .then((stats) => (stats.isDirectory() ? 'folder' : stats.isFile() ? 'file' : null))
        .catch(() => null);
      return kind ? { name, kind } : null;
    }),
  );
  const all = [...files, ...linked.filter((entry) => entry !== null)].toSorted(
    (one, other) => Number(one.kind === 'file') - Number(other.kind === 'file') || names.compare(one.name, other.name),
  );
  const shown = all.slice(0, MAX_LOCAL_FILES);
  const picked = requested !== null ? all.find((entry) => entry.kind === 'file' && entry.name === requested) : undefined;
  if (picked && !shown.includes(picked)) shown[shown.length - 1] = picked;
  return { folder, entries: shown, more: all.length - shown.length, selected: picked?.name ?? null, home, sshFolder };
}
