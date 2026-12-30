import { randomBytes } from 'node:crypto';
import { mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { appendFile, link, lstat, open, rename, rm, stat, type FileHandle } from 'node:fs/promises';
import { join, posix } from 'node:path';
import type { SFTPWrapper, Stats } from 'ssh2';
import type { DeleteRequest, DownloadRequest, PartQuery, StoredServer, Transfer, TransferAnswer, UploadCheckAnswer, UploadCheckRequest, UploadRequest } from '../contract.ts';
import { entryOf } from './connections.ts';
import { deleteItem } from './delete.ts';
import { messageOf, ServiceError } from './errors.ts';
import { announceState } from './events.ts';
import { ask, isSavingFile, lookUp, openSftp, partName, requireExact, statusOf, withSftp } from './files.ts';
import { inTime, isFolder } from './local.ts';
import { shortenHome } from './ssh-config.ts';
import { dataFolder, findServer, isSameTarget, saveLastFolder } from './store.ts';

/** Without a part for this long, the window that hands the files over is gone. */
const HAND_OVER_IDLE = 60_000;
/** Without a byte moved for this long, the server is taken to have stopped answering. */
const STALLED = 60_000;
const ANNOUNCED_EVERY = 250;
// As many requests of this size as ssh2 itself keeps running for a file.
const REQUESTS = 64;
const CHUNK = 32_768;
/** What a file system without hard links answers, such as a FAT stick. */
const NO_LINKS = ['EPERM', 'ENOTSUP', 'EOPNOTSUPP'];

type UploadFile = {
  name: string;
  size: number;
  /** The version of the file the user agreed to replace. A file without one is new. */
  agreed?: string;
  /** How much of it the panel has handed over. */
  staged: number;
  /** Settles when all of it is here. */
  ready: Promise<void>;
  setReady: () => void;
};
type Job = {
  transfer: Omit<Transfer, 'canRetry'>;
  controller: AbortController;
  /** It may not replace what is at the target, and another try would end the same way. */
  isRefused: boolean;
} & (
  | { kind: 'upload'; files: UploadFile[]; idle: NodeJS.Timeout; isWriting: boolean; isHandOverLost: boolean }
  /** `replaced` is the version of the local file that is replaced. Null saves a new file, with `mode`. */
  | { kind: 'download'; path: string; folder: string; replaced: string | null; mode: number }
  | { kind: 'delete'; itemKind: DeleteRequest['kind'] }
);
type Upload = Extract<Job, { kind: 'upload' }>;
type Download = Extract<Job, { kind: 'download' }>;

/** One job at a time, over all servers. */
let job: Job | null = null;

const uploads = join(dataFolder, 'uploads');
const stagedPath = ({ transfer }: Job, index: number) => join(uploads, `${transfer.id}-${index}`);
// What an earlier run of the service left is of no use to anyone.
mkdirSync(uploads, { recursive: true, mode: 0o700 });
for (const name of readdirSync(uploads)) rmSync(join(uploads, name), { recursive: true, force: true });

const codeOf = (error: unknown) => (error instanceof Error && 'code' in error ? error.code : undefined);
const newTransfer = (server: StoredServer) => ({ id: randomBytes(8).toString('hex'), serverId: server.id, serverName: server.name, done: 0, index: 0, status: 'running' as const, message: '' });
const isStaged = ({ staged, size }: UploadFile) => staged === size;
/** What tells an edited file from the one the user agreed to replace. */
const versionOf = ({ size, mtime }: { size: number; mtime: number | Date }) => `${size} ${Number(mtime)}`;

function refuse(current: Job, reason: string): never {
  current.isRefused = true;
  throw new ServiceError('FAILED', reason);
}

export function readTransfer(): Transfer | null {
  if (!job) return null;
  const canRetry = job.transfer.status === 'failed' && !job.isRefused && (job.kind === 'download' || (job.kind === 'upload' && !job.isHandOverLost && job.files.slice(job.transfer.index).every(isStaged)));
  return { ...job.transfer, canRetry };
}

let announcing: NodeJS.Timeout | null = null;
function announceProgress() {
  announcing ??= setTimeout(() => {
    announcing = null;
    announceState();
  }, ANNOUNCED_EVERY);
}

function requireConnection(serverId: string) {
  const server = findServer(serverId);
  if (entryOf(serverId).connection.status !== 'connected') throw new ServiceError('STALE', `Connect to ${server.name} first.`);
  return server;
}

function requireIdle() {
  if (isSavingFile()) throw new ServiceError('BUSY', 'Wait until the file is saved.');
  if (job?.transfer.status === 'running') throw new ServiceError('BUSY', 'Another upload, download or delete is running. Wait until it ends.');
}

/** Nothing else that moves files may start while a transfer runs. */
export function requireNoTransfer() {
  if (job?.transfer.status === 'running') throw new ServiceError('BUSY', `Wait until the ${job.transfer.kind} ends.`);
}

/** A new name would lead a running delete to other items than the ones that were confirmed. */
export function requireNoDelete(serverId: string) {
  if (isSavingFile()) throw new ServiceError('BUSY', 'Wait until the file is saved.');
  // The same account may be saved twice, and both reach the same files.
  if (job?.kind === 'delete' && job.transfer.status === 'running' && isSameTarget(findServer(job.transfer.serverId), findServer(serverId))) {
    throw new ServiceError('BUSY', 'Wait until the delete ends.');
  }
}

/** Stops the job and forgets it, with what was staged for it. */
function discard() {
  const old = job;
  if (!old) return;
  old.controller.abort();
  if (old.kind === 'upload') {
    clearTimeout(old.idle);
    old.files.forEach((_, index) => rmSync(stagedPath(old, index), { force: true }));
  }
  job = null;
  announceState();
}

/** Does nothing for another job than the one that is shown. */
export function cancelTransfer(id: string): void {
  if (job?.transfer.id !== id || job.transfer.status !== 'running') return;
  // What a delete has done stays done, so it goes on saying what may be left.
  if (job.kind === 'delete') fail(job, job.controller, `Deleting ${job.transfer.name} was cancelled, ${unfinished(job)}`);
  else discard();
}

export function dismissTransfer(id: string): void {
  if (job?.transfer.id === id && job.transfer.status !== 'running') discard();
}

/** How a sentence about an interrupted run ends. */
function unfinished(current: Job): string {
  const { name } = current.transfer;
  if (current.kind === 'delete') return current.itemKind === 'folder' ? `so some items in ${name} may remain.` : `so ${name} may not have been deleted.`;
  return `so ${name} was not ${current.kind === 'upload' ? 'uploaded' : 'downloaded'}.`;
}

/** A removed server has nothing left to retry. */
export function forgetTransfer(serverId: string): void {
  if (job?.transfer.serverId === serverId) discard();
}

export function retryTransfer(id: string): void {
  if (job?.transfer.id !== id || !readTransfer()?.canRetry) return;
  requireConnection(job.transfer.serverId);
  Object.assign(job.transfer, { status: 'running', message: '' });
  void run(job);
  announceState();
}

function fail(current: Job, controller: AbortController, message: string) {
  if (controller.signal.aborted || current.transfer.status !== 'running') return;
  Object.assign(current.transfer, { status: 'failed', message });
  controller.abort();
  announceState();
}

export async function checkUpload({ id, folder, names }: UploadCheckRequest): Promise<UploadCheckAnswer> {
  return withSftp(findServer(id), { verb: 'list', noun: 'folder', path: folder }, async (sftp) => {
    const versions = new Map<string, string>();
    for (let start = 0; start < names.length; start += REQUESTS) {
      await Promise.all(
        names.slice(start, start + REQUESTS).map(async (name) => {
          const path = posix.join(folder, name);
          const found = await lookUp(sftp, 'lstat', path);
          if (!found) return;
          const target = found.isSymbolicLink() ? await lookUp(sftp, 'stat', path) : found;
          if (target?.isDirectory()) throw new ServiceError('FAILED', `${name} is a folder in ${folder}, and a folder is not replaced.`);
          versions.set(name, target ? versionOf(target) : '');
        }),
      );
    }
    return { taken: names.flatMap((name) => (versions.has(name) ? { name, version: versions.get(name) ?? '' } : [])) };
  });
}

export function startUpload({ id, folder, files, replace }: UploadRequest): TransferAnswer {
  const server = requireConnection(id);
  requireIdle();
  // A drop can hold two, from different folders, and the second would replace the first.
  const twice = files.find(({ name }, index) => files.findIndex((file) => file.name === name) !== index);
  if (twice) throw new ServiceError('FAILED', `Two of the files are named ${twice.name}. Upload them one at a time.`);
  discard();
  const transfer = { ...newTransfer(server), kind: 'upload' as const, folder, name: files[0]?.name ?? '', count: files.length, total: files.reduce((sum, { size }) => sum + size, 0) };
  const upload: Upload = {
    kind: 'upload',
    transfer,
    controller: new AbortController(),
    isRefused: false,
    isWriting: false,
    isHandOverLost: false,
    idle: setTimeout(() => loseHandOver(upload), HAND_OVER_IDLE),
    files: files.map(({ name, size }) => {
      const { promise, resolve } = Promise.withResolvers<void>();
      if (size === 0) resolve();
      return { name, size, agreed: replace.find((replaced) => replaced.name === name)?.version, staged: 0, ready: promise, setReady: resolve };
    }),
  };
  upload.files.forEach((_, index) => writeFileSync(stagedPath(upload, index), '', { mode: 0o600 }));
  job = upload;
  if (upload.files.every(isStaged)) clearTimeout(upload.idle);
  void run(upload);
  announceState();
  return { transfer: transfer.id };
}

function loseHandOver(upload: Upload) {
  upload.isHandOverLost = true;
  fail(upload, upload.controller, 'The upload was interrupted before OpenChamber had all of it. Choose the files again.');
  announceState();
}

/** One piece of a file from the panel. Also taken after the sending failed, so that Try again needs no file. */
export async function uploadPart({ transfer, file, offset }: PartQuery, bytes: Buffer): Promise<void> {
  const upload = job;
  if (upload?.kind !== 'upload' || upload.transfer.id !== transfer || upload.isHandOverLost || upload.transfer.status === 'done') {
    throw new ServiceError('STALE', 'This upload has ended.');
  }
  const next = upload.files.findIndex((candidate) => !isStaged(candidate));
  const target = upload.files[file];
  if (upload.isWriting || !target || file !== next || offset !== target.staged || offset + bytes.length > target.size) {
    throw new ServiceError('BAD_REQUEST', `The part of file ${file} at ${offset} is not the one that is expected.`);
  }
  upload.isWriting = true;
  upload.idle.refresh();
  const path = stagedPath(upload, file);
  try {
    await appendFile(path, bytes);
  } catch (error) {
    upload.isHandOverLost = true;
    clearTimeout(upload.idle);
    const reason = codeOf(error) === 'ENOSPC' ? 'The disk of this computer is full' : `OpenChamber could not keep the file (${messageOf(error)})`;
    fail(upload, upload.controller, `${reason}, so ${target.name} was not uploaded.`);
    announceState();
    throw new ServiceError('STALE', 'This upload has ended.');
  } finally {
    upload.isWriting = false;
    // Cancelled meanwhile, and writing made the file again.
    if (job !== upload) rmSync(path, { force: true });
  }
  target.staged += bytes.length;
  if (!isStaged(target)) return;
  target.setReady();
  if (upload.files.every(isStaged)) clearTimeout(upload.idle);
  announceState();
}

export async function startDownload({ id, path, folder, isReplacing }: DownloadRequest): Promise<TransferAnswer> {
  const server = requireConnection(id);
  // Only the last part of the path, so a name from the server cannot reach another local folder.
  const name = path.slice(path.lastIndexOf('/') + 1);
  if (['', '.', '..'].includes(name) || name.includes('\0')) throw new ServiceError('FAILED', `${path} cannot be saved, because it has no usable file name.`);
  requireIdle();
  const stats = await withSftp(server, { verb: 'read', noun: 'file', path }, (sftp) => ask<Stats>((done) => sftp.stat(path, done)));
  if (!stats.isFile()) throw new ServiceError('FAILED', `${path} is not a regular file, so it cannot be downloaded.`);
  if (!(await inTime(folder, isFolder(folder)))) throw new ServiceError('FAILED', `There is no folder at ${folder}.`);
  const local = join(folder, name);
  const existing = await lstat(local).catch(() => null);
  if (existing && (await isFolder(local))) throw new ServiceError('FAILED', `${name} is a folder in ${shortenHome(folder)}, and a folder is not replaced.`);
  if (existing && !isReplacing) throw new ServiceError('EXISTS', `${shortenHome(folder)} on this computer already has a file with this name.`);
  await saveLastFolder(folder);
  // Again, because the connection may have ended meanwhile, and another window may have started a job.
  requireConnection(id);
  requireIdle();
  discard();
  const transfer = { ...newTransfer(server), kind: 'download' as const, folder: shortenHome(folder), name, count: 1, total: stats.size };
  // As OpenSSH's own download does: the server file's permissions, so a private file stays private, and the owner can write it.
  const mode = (stats.mode & 0o777) | 0o600;
  job = { kind: 'download', transfer, controller: new AbortController(), isRefused: false, path, folder, replaced: existing && versionOf(existing), mode };
  void run(job);
  announceState();
  return { transfer: transfer.id };
}

/**
 * Deleted again only when the user confirms it again, so a failed one is not retried: what has the name by
 * then may be something else.
 */
export function startDelete({ id, folder, name, kind }: DeleteRequest): TransferAnswer {
  const server = requireConnection(id);
  requireExact(folder, name);
  requireIdle();
  discard();
  const transfer = { ...newTransfer(server), kind: 'delete' as const, folder, name, count: 1, total: 0 };
  job = { kind: 'delete', transfer, controller: new AbortController(), isRefused: false, itemKind: kind };
  void run(job);
  announceState();
  return { transfer: transfer.id };
}

/** What the steps of one run share. */
type Running = {
  sftp: SFTPWrapper;
  /** When the channel is gone, and with it everything it was asked to do. */
  closed: Promise<void>;
  signal: AbortSignal;
  /** Fails when the run is cancelled or given up, so no step is waited for in vain. */
  unlessStopped: <Value>(step: Promise<Value>) => Promise<Value>;
  /** Tells that bytes moved, or that a new step began. */
  moved: () => void;
};

async function run(current: Job): Promise<void> {
  const controller = new AbortController();
  current.controller = controller;
  const { signal } = controller;
  const { transfer } = current;
  const { user, host } = findServer(transfer.serverId);
  const { client, closing } = entryOf(transfer.serverId);
  const lost = () => fail(current, controller, `The connection to ${host} was lost, ${unfinished(current)}`);
  if (!client) return lost();
  closing.signal.addEventListener('abort', lost);
  const stopped = new Promise<never>((_resolve, reject) => signal.addEventListener('abort', () => reject(new Error('stopped'))));
  stopped.catch(() => {});
  const unlessStopped = <Value>(step: Promise<Value>) => Promise.race([step, stopped]);
  let stall: NodeJS.Timeout | undefined;
  const moved = () => {
    clearTimeout(stall);
    stall = setTimeout(() => fail(current, controller, `${host} stopped answering, ${unfinished(current)}`), STALLED);
  };
  try {
    moved();
    const opening = openSftp(client);
    // Ending the channel is the only way to stop what runs on it. It may open after the run was stopped.
    opening.then((sftp) => (signal.aborted ? sftp.end() : signal.addEventListener('abort', () => sftp.end())), () => {});
    const sftp = await unlessStopped(opening);
    const closed = new Promise<void>((resolve) => sftp.once('close', () => resolve()));
    void closed.then(() => lost());
    const running: Running = { sftp, closed, signal, unlessStopped, moved };
    if (current.kind === 'download') await fetchFile(current, running);
    else if (current.kind === 'delete') {
      const kept = await deleteItem({ folder: transfer.folder, name: transfer.name, kind: current.itemKind }, running, () => {
        transfer.done += 1;
        announceProgress();
      });
      if (kept) {
        const isDenied = statusOf(kept) === 3;
        if (current.itemKind === 'folder') throw new ServiceError('FAILED', `Some items in ${transfer.name} remain. ${isDenied ? `The user ${user} is not allowed to delete them.` : `${host} did not delete them.`}`);
        throw new ServiceError('FAILED', isDenied ? `The user ${user} is not allowed to delete ${transfer.name}.` : `Could not delete ${transfer.name}. ${kept.message}`);
      }
    } else {
      // Try again goes on with the file that failed.
      for (const [index, file] of current.files.entries()) {
        if (index < transfer.index) continue;
        transfer.index = index;
        transfer.name = file.name;
        announceProgress();
        // Waiting for the panel is watched by the timer of the hand-over.
        clearTimeout(stall);
        await unlessStopped(file.ready);
        moved();
        await sendFile(current, file, running);
      }
    }
    if (signal.aborted) return;
    transfer.status = 'done';
    // A delete counts items and has no total.
    if (current.kind !== 'delete') transfer.done = transfer.total;
    announceState();
    sftp.end();
  } catch (error) {
    if (current.kind !== 'delete' || error instanceof ServiceError) fail(current, controller, explain(error, transfer, { user, host }));
    // An error without a status did not come from the server: the channel is gone.
    else if (statusOf(error) === undefined) fail(current, controller, `The file connection to ${host} was closed, ${unfinished(current)}`);
    else fail(current, controller, `Could not delete ${transfer.name}, ${unfinished(current)} ${messageOf(error)}`);
  } finally {
    clearTimeout(stall);
    closing.signal.removeEventListener('abort', lost);
  }
}

async function sendFile(upload: Upload, file: UploadFile, { sftp, closed, signal, unlessStopped, moved }: Running): Promise<void> {
  const { transfer } = upload;
  const step = <Value>(start: Parameters<typeof ask<Value>>[0]) => unlessStopped(ask(start));
  const folder = await step<string>((done) => sftp.realpath(transfer.folder, done));
  let target = posix.join(folder, file.name);
  /** The permissions of the file that is replaced. Without one the file is new, and nothing is overwritten. */
  let mode: number | undefined;
  if (file.agreed !== undefined) {
    const found = await unlessStopped(lookUp(sftp, 'lstat', target));
    if (found) {
      // The file a link points to is replaced, and the link stays.
      if (found.isSymbolicLink()) target = await step<string>((done) => sftp.realpath(target, done)).catch((error) => (statusOf(error) === 2 ? target : Promise.reject(error)));
      const stats = await unlessStopped(lookUp(sftp, 'stat', target));
      if (!stats) throw new ServiceError('FAILED', `${file.name} is a link that leads nowhere, so it was not replaced.`);
      if (!stats.isFile()) throw new ServiceError('FAILED', `${file.name} is not a regular file on the server, so it was not replaced.`);
      mode = stats.mode & 0o7777;
    }
  }
  const requireAgreed = async () => {
    const now = await unlessStopped(lookUp(sftp, 'stat', target));
    if (now && versionOf(now) !== file.agreed) refuse(upload, `${file.name} changed on the server meanwhile, so it was not replaced. Upload it again to replace it.`);
  };
  if (mode !== undefined) await requireAgreed();
  const part = posix.join(posix.dirname(target), partName());
  const before = upload.files.slice(0, transfer.index).reduce((sum, { size }) => sum + size, 0);
  transfer.done = before;
  try {
    await step<void>((done) =>
      sftp.fastPut(
        stagedPath(upload, transfer.index),
        part,
        {
          ...(mode === undefined ? {} : { mode }),
          step: (sent) => {
            if (signal.aborted) return;
            transfer.done = before + sent;
            moved();
            announceProgress();
          },
        },
        (error) => done(error, undefined),
      ),
    );
    if (mode === undefined) {
      // A plain rename is refused when the name is taken by now.
      await step<void>((done) => sftp.rename(part, target, (error) => done(error, undefined))).catch(async (error) => {
        if (!(await unlessStopped(lookUp(sftp, 'lstat', target)))) throw error;
        refuse(upload, `${file.name} appeared on the server meanwhile, so it was not replaced. Upload it again to replace it.`);
      });
    } else {
      // Again, because fastPut ignores a failure and skips an empty file.
      await step<void>((done) => sftp.chmod(part, mode, (error) => done(error, undefined)));
      // Again, because sending may have taken long.
      await requireAgreed();
      await step<void>((done) => sftp.ext_openssh_rename(part, target, (error) => done(error, undefined))).catch((error) => {
        if (!messageOf(error).includes('does not support this extended request')) throw error;
        throw new ServiceError('FAILED', 'This server cannot replace a file in one step. Delete the old file first.');
      });
    }
  } catch (error) {
    void removePart(transfer.serverId, part, sftp, closed);
    throw error;
  }
  rmSync(stagedPath(upload, transfer.index), { force: true });
}

/** Through a new channel, once the old one has done all it will do. A lost connection leaves the part. */
async function removePart(serverId: string, part: string, old: SFTPWrapper, closed: Promise<void>): Promise<void> {
  old.end();
  await closed;
  const { client, connection } = entryOf(serverId);
  if (connection.status !== 'connected' || !client) return;
  try {
    const sftp = await openSftp(client);
    await ask<void>((done) => sftp.unlink(part, (error) => done(error, undefined))).finally(() => sftp.end());
  } catch {
    // It was not made, or the server does not let it go. Nothing of the user's is affected.
  }
}

async function fetchFile(download: Download, running: Running): Promise<void> {
  const { transfer, folder, replaced } = download;
  const target = join(folder, transfer.name);
  const part = join(folder, partName());
  const old = replaced === null ? null : await stat(target).catch(() => null);
  const file = await open(part, 'wx', download.mode);
  try {
    // A file that is replaced keeps its permissions. Some file systems have none to set.
    if (old) await file.chmod(old.mode & 0o7777).catch(() => {});
    await copyDown(download, file, running).finally(() => file.close());
    // The last moment at which a cancel counts.
    running.signal.throwIfAborted();
    if (replaced === null) await placeNew(download, part, target);
    else {
      const now = await lstat(target).catch(() => null);
      if (now && versionOf(now) !== replaced) refuse(download, `${transfer.name} changed in ${transfer.folder} meanwhile, so it was not replaced. Download it again to replace it.`);
      await rename(part, target);
    }
  } finally {
    // Gone already when it was renamed.
    await rm(part, { force: true }).catch(() => {});
  }
}

/** Fails when the name is taken by now. */
async function placeNew(download: Download, part: string, target: string): Promise<void> {
  try {
    await link(part, target);
  } catch (error) {
    if (codeOf(error) !== 'EEXIST') {
      if (!NO_LINKS.includes(String(codeOf(error)))) throw error;
      // A copy would leave half a file under the real name if the service were killed. The name is looked up instead.
      if (!(await lstat(target).catch(() => null))) return rename(part, target);
    }
    const { name, folder } = download.transfer;
    refuse(download, `${name} appeared in ${folder} meanwhile, so it was not replaced. Download it again to replace it.`);
  }
}

/**
 * Not `fastGet`: after a failed write it goes on writing to a file number that it has closed, which another file may
 * have by then, and it never ends when the remote file gets shorter.
 */
async function copyDown(download: Download, file: FileHandle, { sftp, unlessStopped, moved }: Running): Promise<void> {
  const step = <Value>(start: Parameters<typeof ask<Value>>[0]) => unlessStopped(ask(start));
  const { transfer, path } = download;
  const handle = await step<Buffer>((done) => sftp.open(path, 'r', done));
  const { size } = await step<Stats>((done) => sftp.fstat(handle, done));
  // Files such as those under /proc report no size, and would be saved empty.
  if (size === 0 && (await step<number>((done) => sftp.read(handle, Buffer.alloc(1), 0, 1, 0, done)))) {
    refuse(download, `${transfer.name} does not say how large it is, so it cannot be downloaded.`);
  }
  transfer.total = size;
  transfer.done = 0;
  let next = 0;
  let isFailed = false;
  const copyChunks = async () => {
    const buffer = Buffer.allocUnsafe(CHUNK);
    while (next < size && !isFailed) {
      const start = next;
      const length = Math.min(CHUNK, size - start);
      next += length;
      for (let got = 0; got < length; ) {
        const count = await step<number>((done) => sftp.read(handle, buffer, got, length - got, start + got, done));
        if (!count) throw new ServiceError('FAILED', `${transfer.name} changed on the server while it was read, so it was not downloaded.`);
        for (let written = 0; written < count; ) {
          written += (await file.write(buffer, got + written, count - written, start + got + written)).bytesWritten;
        }
        got += count;
        transfer.done += count;
        moved();
        announceProgress();
      }
    }
  };
  await Promise.all(
    Array.from({ length: REQUESTS }, () =>
      copyChunks().catch((error) => {
        isFailed = true;
        throw error;
      }),
    ),
  );
}

function explain(error: unknown, { kind, name, folder }: Job['transfer'], { user, host }: Pick<StoredServer, 'user' | 'host'>): string {
  if (error instanceof ServiceError) return error.message;
  const isUpload = kind === 'upload';
  const not = isUpload ? `so ${name} was not uploaded.` : `so ${name} was not saved.`;
  switch (codeOf(error)) {
    // The status numbers of SFTP.
    case 2:
      return isUpload ? `The folder ${folder} is gone on ${host}, ${not}` : `${name} is no longer on ${host}.`;
    case 3:
      return isUpload ? `The user ${user} is not allowed to write in ${folder}, ${not}` : `The user ${user} is not allowed to read ${name}.`;
    case 4:
      return isUpload ? `${host} refused to write ${name}. Its disk may be full.` : `${host} could not read ${name}.`;
    // This computer.
    case 'ENOSPC':
    case 'EDQUOT':
      return `The disk of this computer is full, ${not}`;
    case 'EACCES':
    case 'EPERM':
    case 'EROFS':
      return `You are not allowed to write in ${folder} on this computer, ${not}`;
    case 'ENOENT':
      return `The folder ${folder} is gone on this computer, ${not}`;
  }
  if (messageOf(error).includes('subsystem')) return `${host} does not offer access to files (SFTP).`;
  if (statusOf(error) === undefined && messageOf(error) === 'No response from server') return `The connection to ${host} was lost, ${not}`;
  return `Could not ${isUpload ? 'upload' : 'download'} ${name}. ${messageOf(error)}`;
}
