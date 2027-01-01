import type { Bookmark } from '../contract.ts';
import { announceState } from './events.ts';
import { ServiceError } from './errors.ts';
import { changeServers, findServer } from './store.ts';

const MAX_BOOKMARKS = 100;
const MAX_RECENTS = 8;

export async function setBookmark({ id, path, kind, isOn }: { id: string; path: string; kind: Bookmark['kind']; isOn: boolean }): Promise<void> {
  const server = findServer(id);
  const found = server.bookmarks.find((bookmark) => bookmark.path === path);
  if (isOn ? found?.kind === kind : !found) return;
  if (isOn && !found && server.bookmarks.length >= MAX_BOOKMARKS) {
    throw new ServiceError('CONFLICT', `You can bookmark up to ${MAX_BOOKMARKS} paths on a server.`);
  }
  let isChanged = false;
  await changeServers((servers) =>
    servers.map((candidate) => {
      if (candidate.id !== id) return candidate;
      const current = candidate.bookmarks.find((bookmark) => bookmark.path === path);
      if (isOn) {
        if (current?.kind === kind) return candidate;
        isChanged = true;
        if (current) return { ...candidate, bookmarks: candidate.bookmarks.map((bookmark) => (bookmark.path === path ? { path, kind } : bookmark)) };
        if (candidate.bookmarks.length >= MAX_BOOKMARKS) throw new ServiceError('CONFLICT', `You can bookmark up to ${MAX_BOOKMARKS} paths on a server.`);
        return { ...candidate, bookmarks: [...candidate.bookmarks, { path, kind }] };
      }
      if (!current) return candidate;
      isChanged = true;
      return { ...candidate, bookmarks: candidate.bookmarks.filter((bookmark) => bookmark.path !== path) };
    }),
  );
  if (isChanged) announceState();
}

export async function rememberRecent({ id, path }: { id: string; path: string }): Promise<void> {
  const server = findServer(id);
  if (server.recents[0] === path) return;
  let isChanged = false;
  await changeServers((servers) =>
    servers.map((candidate) => {
      if (candidate.id !== id || candidate.recents[0] === path) return candidate;
      isChanged = true;
      return { ...candidate, recents: [path, ...candidate.recents.filter((recent) => recent !== path)].slice(0, MAX_RECENTS) };
    }),
  );
  if (isChanged) announceState();
}
