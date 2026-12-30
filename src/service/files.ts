import { posix } from 'node:path';
import type { Client, FileEntryWithStats, SFTPWrapper, Stats } from 'ssh2';
import type { FileAnswer, FileEntry, FilesRequest, ListAnswer, NameRequest, RenameRequest, StoredServer } from '../contract.ts';
import { entryOf } from './connections.ts';
import { messageOf, ServiceError } from './errors.ts';
import { findServer } from './store.ts';

// Below the 20 seconds after which the host stops the service.
const DEADLINE = 15_000;
const MAX_ENTRIES = 5000;
const MAX_FILE = 1_048_576;
// As many requests as OpenSSH's own client keeps running.
const MAX_STATS = 64;

const names = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

export async function listFolder(request: FilesRequest): Promise<ListAnswer> {
  const server = findServer(request.id);
  const entry = entryOf(server.id);
  return listThrough(entry, () => entry.connection.status === 'connected', server, request.path || server.folder, 'This connection has ended.');
}

/** Lists folders over any connection, such as a temporary one from the server form. */
export async function listThrough(
  holder: SftpHolder,
  isOpen: () => boolean,
  target: Pick<StoredServer, 'host' | 'user'>,
  asked: string,
  endedMessage: string,
): Promise<ListAnswer> {
  const resolved = asked.replace(/^~(\/|$)/, '') || '.';
  return withSftpChannel(holder, isOpen, target, { verb: 'list', noun: 'folder', path: asked || '~' }, (sftp) => listSftp(sftp, resolved), endedMessage);
}

async function listSftp(sftp: SFTPWrapper, target: string): Promise<ListAnswer> {
  const path = await ask<string>((done) => sftp.realpath(target, done));
  const found = (await ask<FileEntryWithStats[]>((done) => sftp.readdir(path, done)))
    // A server could send these to reach another folder.
    .filter(({ filename }) => !['', '.', '..'].includes(filename) && !filename.includes('/'));
  // A link may lead to a folder, so links are cut together with the folders.
  const mayBeFolder = ({ attrs }: FileEntryWithStats) => Number(attrs.isDirectory() || attrs.isSymbolicLink());
  const shown = found.toSorted((one, other) => mayBeFolder(other) - mayBeFolder(one) || names.compare(one.filename, other.filename)).slice(0, MAX_ENTRIES);
  const entries: FileEntry[] = [];
  for (let start = 0; start < shown.length; start += MAX_STATS) {
    entries.push(...(await Promise.all(shown.slice(start, start + MAX_STATS).map((entry) => toEntry(sftp, path, entry)))));
  }
  const isFolder = ({ kind }: FileEntry) => Number(kind === 'folder');
  entries.sort((one, other) => isFolder(other) - isFolder(one) || names.compare(one.name, other.name));
  return { path, entries, more: found.length - shown.length };
}

async function toEntry(sftp: SFTPWrapper, folder: string, { filename, attrs }: FileEntryWithStats): Promise<FileEntry> {
  const isLink = attrs.isSymbolicLink();
  // A link counts as what it points to. One that leads nowhere, or where this user may not look, is neither.
  // Without an answer of the server nothing is known about it.
  const target = isLink ? await ask<Stats>((done) => sftp.stat(posix.join(folder, filename), done)).catch((error) => (statusOf(error) === undefined ? Promise.reject(error) : null)) : attrs;
  const kind = target?.isDirectory() ? 'folder' : target?.isFile() ? 'file' : 'other';
  const { size, mtime } = target ?? attrs;
  return { name: filename, kind, isLink, size, modifiedAt: mtime * 1000 };
}

export async function readRemoteFile({ id, path }: FilesRequest): Promise<FileAnswer> {
  return withSftp(findServer(id), { verb: 'read', noun: 'file', path }, async (sftp) => {
    const stats = await ask<Stats>((done) => sftp.stat(path, done));
    // Opening a pipe or a device could wait for ever.
    if (!stats.isFile()) throw new ServiceError('FAILED', `${path} is not a regular file, so it cannot be opened.`);
    if (stats.size > MAX_FILE) return { path, size: stats.size, kind: 'large' };
    const handle = await ask<Buffer>((done) => sftp.open(path, 'r', done));
    // The server's size is not trusted. One byte more than fits tells that a file is too large.
    const buffer = Buffer.allocUnsafe(MAX_FILE + 1);
    let length = 0;
    try {
      while (length < buffer.length) {
        const count = await ask<number>((done) => sftp.read(handle, buffer, length, buffer.length - length, length, done));
        if (!count) break;
        length += count;
      }
    } finally {
      sftp.close(handle, () => {});
    }
    if (length > MAX_FILE) return { path, size: length, kind: 'large' };
    const bytes = buffer.subarray(0, length);
    const text = bytes.subarray(0, 8000).includes(0) ? null : decode(bytes);
    return text === null ? { path, size: length, kind: 'binary' } : { path, size: length, kind: 'text', text };
  });
}

function decode(bytes: Buffer): string | null {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return null;
  }
}

/**
 * A name that is not UTF-8 is read with this sign in place of its bytes. Sent back, it would name nothing, or
 * another file that really has the sign.
 */
export function requireExact(...paths: string[]) {
  if (paths.some((path) => path.includes('\uFFFD'))) throw new ServiceError('FAILED', 'This name is not valid UTF-8, so it cannot be changed from here. Use the terminal.');
}

/** A link anywhere in the path would lead a change to another folder than the one that was shown. */
export async function isSameFolder(sftp: SFTPWrapper, folder: string): Promise<boolean> {
  return (await ask<string>((done) => sftp.realpath(folder, done))) === folder;
}

/** Null when there is nothing at the path. */
export const lookUp = (sftp: SFTPWrapper, how: 'stat' | 'lstat', path: string) =>
  ask<Stats>((done) => sftp[how](path, done)).catch((error) => (statusOf(error) === 2 ? null : Promise.reject(error)));

async function requireSameFolder(sftp: SFTPWrapper, folder: string) {
  if (!(await isSameFolder(sftp, folder))) throw new ServiceError('FAILED', `${folder} changed meanwhile. Refresh the list and try again.`);
}

async function requireFree(sftp: SFTPWrapper, path: string) {
  if (await lookUp(sftp, 'lstat', path)) throw new ServiceError('EXISTS', `${posix.basename(path)} already exists here. Choose another name.`);
}

export async function renameItem({ id, folder, name, newName }: RenameRequest): Promise<void> {
  if (newName === name) return;
  requireExact(folder, name);
  const from = posix.join(folder, name);
  const to = posix.join(folder, newName);
  await withSftp(findServer(id), { verb: 'rename', noun: 'file or folder', path: from }, async (sftp) => {
    await requireSameFolder(sftp, folder);
    // Asked first, because OpenSSH moves a link over a link that leads nowhere.
    await requireFree(sftp, to);
    await ask<void>((done) => sftp.rename(from, to, (error) => done(error, undefined))).catch(async (error) => {
      // Taken since it was asked.
      if (statusOf(error) === 4) await requireFree(sftp, to);
      throw error;
    });
  });
}

export async function createFolder({ id, folder, name }: NameRequest): Promise<void> {
  requireExact(folder);
  const path = posix.join(folder, name);
  await withSftp(findServer(id), { verb: 'add a folder in', noun: 'folder', path: folder }, async (sftp) => {
    await requireSameFolder(sftp, folder);
    await ask<void>((done) => sftp.mkdir(path, (error) => done(error, undefined))).catch(async (error) => {
      if (statusOf(error) === 4) await requireFree(sftp, path);
      throw error;
    });
  });
}

export async function createFile({ id, folder, name }: NameRequest): Promise<void> {
  requireExact(folder);
  const path = posix.join(folder, name);
  await withSftp(findServer(id), { verb: 'add a file in', noun: 'folder', path: folder }, async (sftp) => {
    await requireSameFolder(sftp, folder);
    // Exclusive create, so a file that appeared meanwhile is never overwritten.
    const handle = await ask<Buffer>((done) => sftp.open(path, 'wx', done)).catch(async (error) => {
      if (statusOf(error) === 4) await requireFree(sftp, path);
      throw error;
    });
    sftp.close(handle, () => {});
  });
}

export function ask<Value>(start: (done: (error: Error | null | undefined, value: Value) => void) => void): Promise<Value> {
  return new Promise((resolve, reject) => start((error, value) => (error ? reject(error) : resolve(value))));
}

type Task = { verb: 'list' | 'read' | 'rename' | 'add a folder in' | 'add a file in'; noun: 'folder' | 'file' | 'file or folder'; path: string };
type SftpHolder = { client: Client | null; sftp: Promise<SFTPWrapper> | null };

/** Runs on the connection's SFTP channel, with one deadline for all its steps. */
export async function withSftp<Answer>(server: StoredServer, task: Task, run: (sftp: SFTPWrapper) => Promise<Answer>): Promise<Answer> {
  const entry = entryOf(server.id);
  return withSftpChannel(entry, () => entry.connection.status === 'connected', server, task, run, 'This connection has ended.');
}

/** Runs on a channel of a held connection, and leaves that holder alone when another replaced it. */
async function withSftpChannel<Answer>(
  holder: SftpHolder,
  isOpen: () => boolean,
  target: Pick<StoredServer, 'host' | 'user'>,
  task: Task,
  run: (sftp: SFTPWrapper) => Promise<Answer>,
  endedMessage: string,
): Promise<Answer> {
  const { client } = holder;
  const ended = () => new ServiceError('STALE', endedMessage);
  if (!client || !isOpen()) throw ended();
  const channel = holder.sftp ?? openChannel(holder, client);
  let timer: NodeJS.Timeout | undefined;
  const late = new Promise<never>((_resolve, reject) => {
    timer = setTimeout(() => {
      // The next call gets a new channel, and closing this one stops the steps still to come.
      if (holder.sftp === channel) holder.sftp = null;
      channel.then((sftp) => sftp.end(), () => {});
      reject(new ServiceError('TIMEOUT', `${target.host} did not answer in time.${task.verb === 'list' ? ' The folder may be too large to show.' : ''}`));
    }, DEADLINE);
  });
  try {
    return await Promise.race([channel.then(run), late]);
  } catch (error) {
    if (holder.client !== client) throw ended();
    throw explain(error, target, task);
  } finally {
    clearTimeout(timer);
  }
}

/** A channel of its own on a connection. */
export const openSftp = (client: Client) =>
  new Promise<SFTPWrapper>((resolve, reject) =>
    client.sftp((error, sftp) => {
      if (error) return reject(error);
      // Without a listener a broken answer of the server would end the service. The channel closes after it.
      sftp.on('error', () => {});
      resolve(sftp);
    }),
  );

function openChannel(holder: SftpHolder, client: Client): Promise<SFTPWrapper> {
  const channel = openSftp(client);
  const forget = () => {
    if (holder.sftp === channel) holder.sftp = null;
  };
  channel.then((sftp) => sftp.on('close', forget), forget);
  holder.sftp = channel;
  return channel;
}

/** The status number of an SFTP answer. An error without one did not come from the server. */
export const statusOf = (error: unknown) => (error instanceof Error && 'code' in error && typeof error.code === 'number' ? error.code : undefined);

function explain(error: unknown, { user, host }: Pick<StoredServer, 'host' | 'user'>, { verb, noun, path }: Task): ServiceError {
  if (error instanceof ServiceError) return error;
  const status = statusOf(error);
  if (status === 2) return new ServiceError('NOT_FOUND', `There is no ${noun} at ${path}.`);
  if (status === 3) return new ServiceError('DENIED', `The user ${user} is not allowed to ${verb === 'list' || verb === 'read' ? 'read it' : 'change this folder'}.`);
  if (status !== undefined) return new ServiceError('FAILED', `Could not ${verb} ${path}. ${messageOf(error)}`);
  if (messageOf(error).includes('subsystem')) return new ServiceError('FAILED', `${host} does not offer access to files (SFTP).`);
  // Such as when another request ran late and took the channel with it.
  return new ServiceError('FAILED', `The file connection to ${host} was closed. Try again.`);
}
