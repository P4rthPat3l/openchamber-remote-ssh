import { mkdir, readdir, stat } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';
import type { LocalAnswer, LocalFolderRequest } from '../contract.ts';
import { runCommand } from './command.ts';
import { messageOf, ServiceError } from './errors.ts';
import { readLastFolder } from './store.ts';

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
