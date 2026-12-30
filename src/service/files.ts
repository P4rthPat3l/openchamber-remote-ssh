import { createHash, randomBytes } from 'node:crypto';
import { posix } from 'node:path';
import type { Client, FileEntryWithStats, SFTPWrapper, Stats } from 'ssh2';
import type { FileAnswer, FileEntry, FileSaveAnswer, FileSaveQuery, FilesRequest, LineEnding, ListAnswer, NameRequest, RenameRequest, StoredServer } from '../contract.ts';
import { entryOf } from './connections.ts';
import { messageOf, ServiceError } from './errors.ts';
import { findServer } from './store.ts';

// Below the 20 seconds after which the host stops the service.
const DEADLINE = 15_000;
const MAX_ENTRIES = 5000;
const MAX_FILE = 1_048_576;
const WRITE_CHUNK = 32_768;
// As many requests as OpenSSH's own client keeps running.
const MAX_STATS = 64;
const hashOf = (bytes: Buffer) => createHash('sha256').update(bytes).digest('hex');
/** A hidden file beside the target, which is renamed over it only when complete. */
export const partName = () => `.remote-ssh-${randomBytes(8).toString('hex')}`;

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
    const raw = await readWholeFile(sftp, path, stats.size);
    if ('largeSize' in raw) return { path, size: raw.largeSize, kind: 'large' };
    const { bytes } = raw;
    const text = bytes.subarray(0, 8000).includes(0) ? null : decode(bytes);
    if (text === null) return { path, size: bytes.length, kind: 'binary' };
    return { path, size: bytes.length, kind: 'text', text, version: hashOf(bytes), lineEnding: lineEndingOf(text), hasBom: hasBomOf(bytes) };
  });
}

type RawRead = { bytes: Buffer } | { largeSize: number };

/** The server's size is not trusted. One byte more than fits tells that a file is too large. */
async function readWholeFile(sftp: SFTPWrapper, path: string, namedSize: number): Promise<RawRead> {
  if (namedSize > MAX_FILE) return { largeSize: namedSize };
  const handle = await ask<Buffer>((done) => sftp.open(path, 'r', done));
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
  return length > MAX_FILE ? { largeSize: length } : { bytes: buffer.subarray(0, length) };
}

const hasBomOf = (bytes: Buffer) => bytes.length >= 3 && bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf;

function lineEndingOf(text: string): LineEnding {
  const withoutCrlf = text.replaceAll('\r\n', '');
  const crlf = (text.length - withoutCrlf.length) / 2;
  const cr = withoutCrlf.match(/\r/g)?.length ?? 0;
  const lf = withoutCrlf.match(/\n/g)?.length ?? 0;
  if ([crlf, cr, lf].filter((count) => count > 0).length > 1) return 'mixed';
  if (crlf > 0) return 'crlf';
  if (cr > 0) return 'cr';
  if (lf > 0) return 'lf';
  return 'none';
}

let isSaving = false;
export const isSavingFile = () => isSaving;

type RegularFile = { target: string; stats: Stats };

async function resolveRegular(sftp: SFTPWrapper, path: string, notFound: string, notRegular: string): Promise<RegularFile> {
  const entry = await lookUp(sftp, 'lstat', path);
  if (!entry) throw new ServiceError('NOT_FOUND', notFound);
  let target = path;
  let stats = entry;
  if (entry.isSymbolicLink()) {
    target = await ask<string>((done) => sftp.realpath(path, done)).catch((error) => {
      if (statusOf(error) === 2) throw new ServiceError('NOT_FOUND', notFound);
      throw error;
    });
    const found = await lookUp(sftp, 'stat', target);
    if (!found) throw new ServiceError('NOT_FOUND', notFound);
    stats = found;
  }
  if (!stats.isFile()) throw new ServiceError('FAILED', notRegular);
  return { target, stats };
}

/**
 * Replaces an existing regular file with the edited UTF-8 text. It writes a hidden file beside the target, sets
 * the target's permissions on it, checks that the target did not change meanwhile, then renames it over the target
 * in one step. The original stays as it was on any failure before the rename.
 */
export async function saveRemoteFile({ id, path, version, lineEnding, bom, overwrite }: FileSaveQuery, body: Buffer): Promise<FileSaveAnswer> {
  if (isSaving) throw new ServiceError('BUSY', 'Wait until the other save ends.');
  const name = posix.basename(path);
  requireExact(path);
  if (body.length > MAX_FILE) throw new ServiceError('FAILED', `${name} is larger than 1 MB, so it cannot be saved here.`);
  let incoming: string;
  try {
    // A leading byte order mark typed in the editor belongs to the text; the file's own BOM is added below.
    incoming = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(body);
  } catch {
    throw new ServiceError('BAD_REQUEST', 'The text is not valid UTF-8.');
  }
  // A text box always holds Unix line breaks. The file's own style is put back before it is written.
  const normalized = incoming.replaceAll('\r\n', '\n').replaceAll('\r', '\n');
  const isOverwrite = overwrite === '1';
  isSaving = true;
  try {
    return await withSftp(findServer(id), { verb: 'write', noun: 'file', path }, async (sftp) => {
      const missing = `${name} is no longer on the server.`;
      const notRegular = `${name} is not a regular file, so it cannot be saved here.`;
      const first = await resolveRegular(sftp, path, missing, notRegular);
      let savedEnding: 'lf' | 'crlf' | 'none';
      let savedBom: boolean;
      if (isOverwrite) {
        savedEnding = lineEnding;
        savedBom = bom === '1';
      } else {
        const current = await readWholeFile(sftp, first.target, first.stats.size);
        if ('largeSize' in current) throw new ServiceError('CONFLICT', `${name} changed on the server since you opened it.`);
        if (hashOf(current.bytes) !== version) throw new ServiceError('CONFLICT', `${name} changed on the server since you opened it.`);
        const decoded = decode(current.bytes);
        if (decoded === null) throw new ServiceError('FAILED', `${name} is not UTF-8 text, so it cannot be saved here.`);
        const ending = lineEndingOf(decoded);
        if (ending === 'mixed' || ending === 'cr') throw new ServiceError('FAILED', `${name} has line endings that cannot be preserved here.`);
        savedEnding = ending;
        savedBom = hasBomOf(current.bytes);
      }
      const eol = savedEnding === 'crlf' ? '\r\n' : '\n';
      const output = Buffer.from(`${savedBom ? '\uFEFF' : ''}${normalized.replaceAll('\n', eol)}`, 'utf8');
      if (output.length > MAX_FILE) throw new ServiceError('FAILED', `${name} is larger than 1 MB, so it cannot be saved here.`);
      const mode = first.stats.mode & 0o7777;
      const part = posix.join(posix.dirname(first.target), partName());
      let isCreated = false;
      let isPlaced = false;
      try {
        const handle = await ask<Buffer>((done) => sftp.open(part, 'wx', mode, done));
        isCreated = true;
        try {
          for (let offset = 0; offset < output.length; offset += WRITE_CHUNK) {
            const length = Math.min(WRITE_CHUNK, output.length - offset);
            await ask<void>((done) => sftp.write(handle, output, offset, length, offset, (error) => done(error, undefined)));
          }
        } finally {
          sftp.close(handle, () => {});
        }
        await ask<void>((done) => sftp.chmod(part, mode, (error) => done(error, undefined)));
        if (!isOverwrite) {
          const changed = `${name} changed on the server while it was being saved.`;
          const last = await resolveRegular(sftp, path, changed, changed);
          if (last.target !== first.target) throw new ServiceError('CONFLICT', changed);
          const again = await readWholeFile(sftp, last.target, last.stats.size);
          if ('largeSize' in again || hashOf(again.bytes) !== version) throw new ServiceError('CONFLICT', changed);
        }
        await ask<void>((done) => sftp.ext_openssh_rename(part, first.target, (error) => done(error, undefined))).catch((error) => {
          if (!messageOf(error).includes('does not support this extended request')) throw error;
          throw new ServiceError('FAILED', 'This server cannot replace a file in one step, so the file was not saved.');
        });
        isPlaced = true;
      } catch (error) {
        if (isCreated && !isPlaced) await ask<void>((done) => sftp.unlink(part, (error) => done(error, undefined))).catch(() => {});
        throw error;
      }
      return { version: hashOf(output), size: output.length };
    });
  } finally {
    isSaving = false;
  }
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

type Task = { verb: 'list' | 'read' | 'write' | 'rename' | 'add a folder in' | 'add a file in'; noun: 'folder' | 'file' | 'file or folder'; path: string };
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
  if (status === 3) {
    if (verb === 'write') return new ServiceError('DENIED', `The user ${user} is not allowed to save ${path}.`);
    return new ServiceError('DENIED', `The user ${user} is not allowed to ${verb === 'list' || verb === 'read' ? 'read it' : 'change this folder'}.`);
  }
  if (status !== undefined) return new ServiceError('FAILED', `Could not ${verb} ${path}. ${messageOf(error)}`);
  if (messageOf(error).includes('subsystem')) return new ServiceError('FAILED', `${host} does not offer access to files (SFTP).`);
  // Such as when another request ran late and took the channel with it.
  return new ServiceError('FAILED', `The file connection to ${host} was closed. Try again.`);
}
