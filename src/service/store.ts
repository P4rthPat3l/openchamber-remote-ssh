import { existsSync, readFileSync } from 'node:fs';
import { rename, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { storeSchema, type StoredServer } from '../contract.ts';
import { messageOf, ServiceError } from './errors.ts';

export const dataFolder = process.env.OPENCHAMBER_SERVICE_DATA_DIR ?? '';
if (!dataFolder) throw new Error('OPENCHAMBER_SERVICE_DATA_DIR must be set');
const file = join(dataFolder, 'servers.json');

let store: Store = { servers: [], lastFolder: null };
type Store = { servers: StoredServer[]; lastFolder: string | null };
// Remembered and never read as an empty list, or the next save would erase the file.
let isBroken = false;
try {
  if (existsSync(file)) store = storeSchema.parse(JSON.parse(readFileSync(file, 'utf8')));
} catch (error) {
  isBroken = true;
  console.error(`failed to read ${file}: ${messageOf(error)}`);
}

export function readServers(): StoredServer[] {
  if (isBroken) throw new ServiceError('BAD_STORE', `Your saved servers could not be read. Repair or remove ${file}, then restart OpenChamber.`);
  return store.servers;
}

export function readLastFolder(): string | null {
  readServers();
  return store.lastFolder;
}

export function findServer(id: string): StoredServer {
  const server = readServers().find((candidate) => candidate.id === id);
  if (!server) throw new ServiceError('NOT_FOUND', 'This server was removed.');
  return server;
}

/** A saved secret goes only to the server, user and key it was saved for. */
export const isSameTarget = (one: Target, other: Target) => (['host', 'port', 'user', 'auth', 'keyPath'] as const).every((field) => one[field] === other[field]);
type Target = Pick<StoredServer, 'host' | 'port' | 'user' | 'auth' | 'keyPath'>;

let lastWrite: Promise<void> = Promise.resolve();

/** Changes run one after another, so none is lost. */
function change(update: (old: Store) => Partial<Store>): Promise<void> {
  const write = lastWrite.then(async () => {
    readServers();
    const next = { ...store, ...update(store) };
    await writeFile(`${file}.new`, JSON.stringify({ version: 1, ...next }, null, 2), { mode: 0o600 });
    await rename(`${file}.new`, file);
    store = next;
  });
  lastWrite = write.catch(() => {});
  return write;
}

export const changeServers = (update: (servers: StoredServer[]) => StoredServer[]) => change(({ servers }) => ({ servers: update(servers) }));
export const saveLastFolder = (lastFolder: string) => change(() => ({ lastFolder }));
