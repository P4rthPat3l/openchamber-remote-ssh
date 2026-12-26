import { posix } from 'node:path';
import type { FileEntryWithStats, SFTPWrapper, Stats } from 'ssh2';
import type { DeleteRequest } from '../contract.ts';
import { ask, isSameFolder, lookUp, statusOf } from './files.ts';
import { ServiceError } from './errors.ts';

// As many requests as OpenSSH's own client keeps running.
const REQUESTS = 64;

type Item = Pick<DeleteRequest, 'folder' | 'name' | 'kind'>;

const kindOf = (found: Stats): Item['kind'] => (found.isSymbolicLink() ? 'link' : found.isDirectory() ? 'folder' : found.isFile() ? 'file' : 'other');
type Running = {
  sftp: SFTPWrapper;
  signal: AbortSignal;
  unlessStopped: <Value>(step: Promise<Value>) => Promise<Value>;
  moved: () => void;
};

/**
 * Deletes one item, and in a folder everything below it, without ever following a link. An item the server
 * does not let go stays, and the others are still deleted. Answers why the first one stayed.
 */
export async function deleteItem({ folder, name, kind }: Item, { sftp, signal, unlessStopped, moved }: Running, onDeleted: () => void): Promise<Error | null> {
  /** One request. Nothing more is asked of the server once the run is stopped. */
  const step = async <Value>(start: () => Promise<Value>): Promise<Value> => {
    signal.throwIfAborted();
    const value = await unlessStopped(start());
    moved();
    return value;
  };
  let kept: Error | null = null;
  /** What is gone already needs no deleting. An answer of the server about one item does not stop the rest. */
  const keep = (error: unknown) => {
    // Without a status the server did not answer, and nothing more can be done.
    if (!(error instanceof Error) || statusOf(error) === undefined) throw error;
    moved();
    if (statusOf(error) !== 2) kept ??= error;
  };
  const remove = (how: 'unlink' | 'rmdir', path: string) =>
    step(() => ask<void>((done) => sftp[how](path, (error) => done(error, undefined)))).then(onDeleted, keep);

  /** False when the folder is gone. Stops everything when something else is in its place now. */
  const isStillThere = async (path: string) => {
    const found = await step(() => lookUp(sftp, 'lstat', path));
    if (!found) return false;
    if (found.isDirectory() && (await step(() => isSameFolder(sftp, path)))) return true;
    throw new ServiceError('FAILED', `${path} changed while it was deleted, so deleting stopped. Some items may remain.`);
  };

  /** Deletes all but the folders in `path`, and answers those. Read in batches, so a huge folder is not held whole. */
  const emptyOfFiles = async (path: string): Promise<string[]> => {
    const folders: string[] = [];
    const handle = await step(() => ask<Buffer>((done) => sftp.opendir(path, done)));
    try {
      for (;;) {
        // Status 1 says that all of the folder has been read.
        const batch = await step(() => ask<FileEntryWithStats[]>((done) => sftp.readdir(handle, done))).catch((error) => (statusOf(error) === 1 ? null : Promise.reject(error)));
        // Looked at after reading and before deleting: a link in this place would lead both somewhere else.
        if (!batch || !(await isStillThere(path))) return folders;
        // A server could send these to reach another folder.
        const entries = batch.filter(({ filename }) => !['', '.', '..'].includes(filename) && !filename.includes('/'));
        for (let start = 0; start < entries.length; start += REQUESTS) {
          await Promise.all(
            entries.slice(start, start + REQUESTS).map(({ filename, attrs }) => {
              const child = posix.join(path, filename);
              if (!attrs.isDirectory()) return remove('unlink', child);
              folders.push(child);
            }),
          );
        }
      }
    } finally {
      sftp.close(handle, () => {});
    }
  };

  const removeFolder = async (path: string): Promise<void> => {
    const folders = await emptyOfFiles(path).catch((error): string[] => {
      keep(error);
      return [];
    });
    for (const child of folders) await removeFolder(child);
    // Once more, because what is below may have taken long.
    if (await isStillThere(path)) await remove('rmdir', path);
  };

  if (!(await step(() => isSameFolder(sftp, folder)))) throw new ServiceError('FAILED', `${folder} changed meanwhile, so nothing was deleted.`);
  const path = posix.join(folder, name);
  const found = await step(() => lookUp(sftp, 'lstat', path));
  if (!found) return null;
  // What the user confirmed is deleted, and not something else that has the name now.
  if (kindOf(found) !== kind) throw new ServiceError('FAILED', `${name} changed since you chose it, so it was not deleted.`);
  if (kind === 'folder') await removeFolder(path);
  else await remove('unlink', path);
  return kept;
}
