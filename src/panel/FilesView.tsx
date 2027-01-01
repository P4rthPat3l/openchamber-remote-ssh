import { moveListSelection, navigationKey } from '@openchamber/sdk/ui';
import {
  RiArrowUpLine,
  RiBookmarkLine,
  RiCloseLine,
  RiDownload2Line,
  RiErrorWarningLine,
  RiFileAddLine,
  RiFileLine,
  RiFolderAddLine,
  RiFolderLine,
  RiFolderOpenLine,
  RiMoreFill,
  RiRefreshLine,
  RiSearchLine,
  RiStarFill,
  RiStarLine,
} from '@remixicon/react';
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type DragEvent } from 'react';
import type { Bookmark, FileEntry, ListAnswer, Transfer, UploadCheckAnswer } from '../contract.ts';
import { below, ContextMenu, longPressMenu, type MenuAt } from './ContextMenu.tsx';
import { Dialog } from './Dialog.tsx';
import { FileReader, sizeText } from './FileReader.tsx';
import { Button, IconButton, Message, Spinner } from './kit.tsx';
import { NameDialog } from './NameDialog.tsx';
import { joinPath, parentPath } from './paths.ts';
import { PlacesMenu } from './PlacesMenu.tsx';
import { SaveDialog } from './SaveDialog.tsx';
import { copy, messageOf, post, ServiceFailure, type Host } from './service.ts';
import { uploadFiles } from './upload.ts';
import { UploadButton } from './UploadButton.tsx';

/** How many names the replace question lists. */
const LISTED = 10;
// The host takes 64,000 characters in one request, and the start of an upload names a replaced file a second time.
const NAMES_LIMIT = 20_000;

function deleteText({ kind, isLink }: FileEntry, server: string): string {
  if (isLink) return `Only the link is deleted from ${server}. What it points to stays. This cannot be undone.`;
  if (kind === 'folder') return `The folder and everything in it are deleted from ${server}. This cannot be undone.`;
  return `It is deleted from ${server}. This cannot be undone.`;
}

/** For a screen reader, which does not see the icon. */
function kindText({ kind, isLink }: FileEntry): string {
  const text = kind === 'other' ? 'Special file' : kind === 'folder' ? 'Folder' : 'File';
  return isLink ? `Link to a ${text.toLowerCase()}` : text;
}

type Props = {
  host: Host;
  serverId: string;
  serverName: string;
  isConnected: boolean;
  transfer: Transfer | null;
  /** The open project folder. */
  directory: string | null;
  /** Where to start. */
  folder: string;
  onFolder: (path: string) => void;
  bookmarks: Bookmark[];
  recents: string[];
  /** The open file with changes not yet on the server, or null. */
  onDirtyChange?: (name: string | null) => void;
};

export function FilesView({ host, serverId, serverName, isConnected, transfer, directory, folder, onFolder, bookmarks, recents, onDirtyChange }: Props) {
  const [list, setList] = useState<ListAnswer>();
  const [failed, setFailed] = useState<{ path: string; message: string }>();
  const [isLoading, setIsLoading] = useState(false);
  /** What is typed in the path field until it is shown or given up. */
  const [draft, setDraft] = useState<string>();
  const [file, setFile] = useState<{ folder: string; entry: FileEntry }>();
  const [menu, setMenu] = useState<MenuAt>();
  const [closeMenu] = useState(() => () => setMenu(undefined));
  const [placesAt, setPlacesAt] = useState<Omit<MenuAt, 'items'>>();
  const [closePlaces] = useState(() => () => setPlacesAt(undefined));
  const [saving, setSaving] = useState<{ path: string; name: string }>();
  /** An upload that waits for the user to agree to replace these names. */
  const [asking, setAsking] = useState<{ folder: string; files: File[]; taken: UploadCheckAnswer['taken'] }>();
  /** The folder to name anew, or to add a file or folder to when there is no entry. */
  const [naming, setNaming] = useState<{ folder: string; entry?: FileEntry; newKind?: 'file' | 'folder' }>();
  const [deleting, setDeleting] = useState<{ folder: string; entry: FileEntry; index: number }>();
  const [isDropping, setIsDropping] = useState(false);
  const [filter, setFilter] = useState('');
  const view = useRef<HTMLDivElement>(null);
  const filterInput = useRef<HTMLInputElement>(null);
  const latest = useRef(0);
  const hadFocus = useRef(false);
  const openedRow = useRef<number>(undefined);
  /** For what answers late, when another folder may be shown. */
  const shownPath = useRef<string>(undefined);
  shownPath.current = list?.path;
  /** The row that gets the focus once the folder shows a change: the new name, or what follows a deleted one. */
  const wanted = useRef<{ folder: string; name: string; isGone: boolean; index: number }>(undefined);
  const current = failed?.path ?? list?.path ?? folder;
  /** Why nothing can be started now. */
  const busy = !isConnected ? 'Connect again first.' : transfer?.status === 'running' ? `Wait until the ${transfer.kind} ends.` : undefined;
  /** A new name during a delete would lead it to other items. */
  const changeRefusal = !isConnected || (transfer?.kind === 'delete' && transfer.serverId === serverId) ? busy : undefined;
  const isFolderBookmarked = list !== undefined && failed === undefined && bookmarks.some((bookmark) => bookmark.path === list.path);
  const shownEntries = useMemo(() => {
    const needle = filter.toLowerCase();
    return !list || needle === '' ? (list?.entries ?? []) : list.entries.filter((entry) => entry.name.toLowerCase().includes(needle));
  }, [list, filter]);

  const load = async (path: string, openFile?: { name: string; path: string }) => {
    if (!isConnected) return;
    const request = ++latest.current;
    // Something typed and not opened gives way to the folder that is.
    setDraft((typed) => (typed === path ? typed : undefined));
    hadFocus.current = view.current?.contains(document.activeElement) ?? false;
    setIsLoading(true);
    try {
      const answer = await post<ListAnswer>(host, '/files/list', { id: serverId, path });
      if (request !== latest.current) return;
      setList(answer);
      setFailed(undefined);
      onFolder(answer.path);
      void post(host, '/paths/recent', { id: serverId, path: answer.path }).catch(() => {});
      if (openFile) {
        const entry = answer.entries.find((candidate) => candidate.name === openFile.name);
        if (entry?.kind === 'file') setFile({ folder: answer.path, entry });
        else void host.toast({ kind: 'error', message: `There is no file at ${openFile.path}.` });
      }
    } catch (error) {
      if (request !== latest.current) return;
      // An ended session is shown as such, and the list stays.
      if (!(error instanceof ServiceFailure && error.code === 'STALE')) setFailed({ path, message: messageOf(error) });
    }
    setDraft((typed) => (typed === path ? undefined : typed));
    setIsLoading(false);
  };

  const changeBookmark = async (path: string, kind: Bookmark['kind'], isOn: boolean) => {
    try {
      await post(host, '/paths/bookmark', { id: serverId, path, kind, isOn });
    } catch (error) {
      await host.toast({ kind: 'error', message: messageOf(error) });
    }
  };

  const openBookmark = (bookmark: Bookmark) => {
    if (!isConnected) return void host.toast({ kind: 'error', message: 'Connect again first.' });
    setFilter('');
    if (bookmark.kind === 'folder') return void load(bookmark.path);
    const cut = bookmark.path.lastIndexOf('/');
    const parent = cut <= 0 ? '/' : bookmark.path.slice(0, cut);
    void load(parent, { name: bookmark.path.slice(cut + 1), path: bookmark.path });
  };

  const openRecent = (path: string) => {
    if (!isConnected) return void host.toast({ kind: 'error', message: 'Connect again first.' });
    setFilter('');
    void load(path);
  };

  useEffect(() => void load(folder), []);
  const wasConnected = useRef(isConnected);
  useEffect(() => {
    if (wasConnected.current === isConnected) return;
    wasConnected.current = isConnected;
    if (!isConnected) return;
    void load(failed?.path ?? list?.path ?? folder);
  }, [isConnected]);
  useEffect(() => {
    setFilter('');
  }, [list?.path]);

  // An upload into the folder that is shown, or a delete in it, has ended, was cancelled or began.
  const change = transfer && transfer.kind !== 'download' && transfer.serverId === serverId && transfer.folder === list?.path ? `${transfer.id} ${transfer.status}` : '';
  const shownChange = useRef(change);
  useEffect(() => {
    // A folder that is loading may have been read before the upload ended, so it is looked at once it has arrived.
    if (shownChange.current === change || isLoading) return;
    shownChange.current = change;
    // Not over the message about another folder that did not open.
    if (list && (!failed || failed.path === list.path) && !change.endsWith('running')) void load(list.path);
  }, [change, isLoading]);

  // The row or button that had the focus is gone with the old folder.
  useLayoutEffect(() => {
    const active = document.activeElement;
    if (!hadFocus.current || !document.hasFocus() || (active !== document.body && !active?.matches(':disabled'))) return;
    (view.current?.querySelector<HTMLElement>('.file-row, [data-testid="files-error"] button') ?? view.current?.querySelector('input'))?.focus();
  }, [list, failed]);

  useLayoutEffect(() => {
    const rows = view.current?.querySelector('.file-list');
    // The row that was the stop for Tab may be gone.
    if (!rows?.querySelector('.file-line [tabindex="0"]')) {
      for (const stop of rows?.querySelector('.file-line')?.querySelectorAll('button') ?? []) stop.tabIndex = 0;
    }
    const next = wanted.current;
    if (!next || !list) return;
    const found = list.entries.findIndex(({ name }) => name === next.name);
    // Not yet read since the change.
    if (next.folder === list.path && (next.isGone ? found >= 0 : found < 0)) return;
    wanted.current = undefined;
    const active = document.activeElement;
    if (next.folder !== list.path || !document.hasFocus() || (active !== document.body && !view.current?.contains(active))) return;
    const shown = next.isGone ? null : shownEntries.findIndex(({ name }) => name === next.name);
    const index = next.isGone ? Math.min(next.index, shownEntries.length - 1) : shown;
    if (index !== null && index >= 0) view.current?.querySelector<HTMLElement>(`.file-list [data-index="${index}"]`)?.focus();
    else (filterInput.current ?? view.current?.querySelector('input'))?.focus();
  }, [list, shownEntries]);

  useLayoutEffect(() => {
    if (file || openedRow.current === undefined || !document.hasFocus()) return;
    view.current?.querySelector<HTMLElement>(`.file-list [data-index="${openedRow.current}"]`)?.focus({ preventScroll: true });
  }, [file]);

  const open = (entry: FileEntry, index: number) => {
    if (!list || !isConnected || entry.kind === 'other') return;
    if (entry.kind === 'folder') return void load(joinPath(list.path, entry.name));
    // A folder still loading would replace the list behind the file.
    latest.current += 1;
    setIsLoading(false);
    openedRow.current = index;
    setFile({ folder: list.path, entry });
  };

  const send = (folder: string, files: File[], replace: UploadCheckAnswer['taken']) =>
    void uploadFiles(host, { id: serverId, folder, files, replace }).catch((error) => host.toast({ kind: 'error', message: messageOf(error) }));

  const startUpload = async (files: File[]) => {
    if (!list || files.length === 0) return;
    if (busy) return void host.toast({ kind: 'error', message: busy });
    if (JSON.stringify(files.map(({ name, size }) => ({ name, size }))).length > NAMES_LIMIT) {
      return void host.toast({ kind: 'error', message: 'Too many files at once. Upload fewer at a time.' });
    }
    try {
      const { taken } = await post<UploadCheckAnswer>(host, '/upload/check', { id: serverId, folder: list.path, names: files.map(({ name }) => name) });
      if (taken.length > 0) setAsking({ folder: list.path, files, taken });
      else send(list.path, files, []);
    } catch (error) {
      await host.toast({ kind: 'error', message: messageOf(error) });
    }
  };

  const drag = (event: DragEvent) => {
    if (!list || failed || !isConnected || !event.dataTransfer.types.includes('Files')) return false;
    event.preventDefault();
    return true;
  };

  const drop = (event: DragEvent) => {
    setIsDropping(false);
    if (!drag(event)) return;
    // A dropped folder looks like a file here, and only its entry tells.
    if ([...event.dataTransfer.items].some((item) => item.webkitGetAsEntry()?.isDirectory)) {
      return void host.toast({ kind: 'error', message: 'Folders cannot be uploaded yet.' });
    }
    void startUpload([...event.dataTransfer.files]);
  };

  const save = ({ name }: FileEntry, folder: string) => setSaving({ path: joinPath(folder, name), name });

  const askName = (entry?: FileEntry, newKind: 'file' | 'folder' = 'folder') => {
    if (!list) return;
    if (changeRefusal) return void host.toast({ kind: 'error', message: changeRefusal });
    setNaming({ folder: list.path, entry, newKind });
  };

  const askDelete = (entry: FileEntry, index: number) => {
    if (!list) return;
    if (busy) return void host.toast({ kind: 'error', message: busy });
    setDeleting({ folder: list.path, entry, index });
  };

  const submitName = async ({ folder, entry, newKind }: { folder: string; entry?: FileEntry; newKind?: 'file' | 'folder' }, name: string) => {
    try {
      if (entry) await post(host, '/files/rename', { id: serverId, folder, name: entry.name, newName: name });
      else if (newKind === 'file') await post(host, '/files/file', { id: serverId, folder, name });
      else await post(host, '/files/folder', { id: serverId, folder, name });
      setFilter('');
      wanted.current = { folder, name, isGone: false, index: 0 };
    } finally {
      // Also after a failure, which may show a taken name or a change that came through late.
      if (shownPath.current === folder) void load(folder);
    }
  };

  const remove = ({ folder, entry, index }: { folder: string; entry: FileEntry; index: number }) => {
    wanted.current = { folder, name: entry.name, isGone: true, index };
    void post(host, '/files/delete', { id: serverId, folder, name: entry.name, kind: entry.isLink ? 'link' : entry.kind }).catch((error) => host.toast({ kind: 'error', message: messageOf(error) }));
  };

  const openMenu = (entry: FileEntry, index: number, at: Omit<MenuAt, 'items'>) => {
    if (!list) return;
    const path = joinPath(list.path, entry.name);
    const isBookmarked = bookmarks.some((bookmark) => bookmark.path === path);
    setMenu({
      ...at,
      items: [
        ...(entry.kind === 'folder' ? [{ id: 'open', label: 'Open', onPick: () => open(entry, index) }] : []),
        ...(entry.kind === 'file'
          ? [
              { id: 'edit', label: 'Edit', onPick: () => open(entry, index) },
              { id: 'download', label: 'Download', disabledReason: busy, onPick: () => save(entry, list.path) },
            ]
          : []),
        { id: 'rename', label: 'Rename', disabledReason: changeRefusal, onPick: () => askName(entry) },
        { id: 'copy', label: 'Copy path', onPick: () => void copy(host, path) },
        ...(entry.kind === 'other'
          ? []
          : [
              {
                id: 'bookmark',
                label: isBookmarked ? 'Remove bookmark' : 'Bookmark',
                onPick: () => void changeBookmark(path, entry.kind === 'folder' ? 'folder' : 'file', !isBookmarked),
              },
            ]),
        { id: 'delete', label: 'Delete from server', isDestructive: true, disabledReason: busy, onPick: () => askDelete(entry, index) },
      ],
    });
  };

  return (
    <div
      className="layers"
      ref={view}
      onKeyDown={(event) => {
        if (!event.altKey || event.ctrlKey || event.metaKey || event.code !== 'KeyN') return;
        const target = event.target;
        if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement || (target instanceof HTMLElement && target.isContentEditable)) return;
        if (!list || file || menu || naming || deleting || asking || saving || view.current?.querySelector('dialog[open]')) return;
        event.preventDefault();
        askName(undefined, event.shiftKey ? 'folder' : 'file');
      }}
    >
      <div className="layer" data-hidden={file !== undefined}>
        <div className="folder-bar">
          <IconButton testId="files-up-button" label="Up one folder" disabled={current === '/'} onClick={() => void load(parentPath(current))}>
            <RiArrowUpLine />
          </IconButton>
          <input
            className="oc-sdk oc-sdk-input"
            data-testid="files-path-input"
            aria-label="Folder path"
            spellCheck={false}
            autoCapitalize="off"
            autoComplete="off"
            value={draft ?? current}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') void load(draft ?? current);
              else if (event.key === 'Escape' && draft !== undefined) {
                event.preventDefault();
                setDraft(undefined);
              }
            }}
          />
          <IconButton testId="files-refresh-button" label="Refresh" onClick={() => void load(current)}>
            <RiRefreshLine className={isLoading ? 'spinning' : undefined} />
          </IconButton>
          <div className="folder-actions">
            <IconButton
              testId="files-bookmark-folder-button"
              label={isFolderBookmarked ? 'Remove bookmark for this folder' : 'Bookmark this folder'}
              title={!list || failed ? 'Open a folder first.' : undefined}
              disabled={!list || failed !== undefined}
              isPressed={isFolderBookmarked}
              onClick={() => list && void changeBookmark(list.path, 'folder', !isFolderBookmarked)}
            >
              {isFolderBookmarked ? <RiStarFill /> : <RiStarLine />}
            </IconButton>
            <IconButton testId="files-places-button" label="Bookmarks and recent folders" onClick={(event) => setPlacesAt(below(event.currentTarget))}>
              <RiBookmarkLine />
            </IconButton>
            <IconButton
              testId="files-new-file-button"
              label="New file (Alt+N)"
              title={changeRefusal ?? (!list || failed ? 'Open a folder first.' : undefined)}
              disabled={changeRefusal !== undefined || !list || failed !== undefined}
              onClick={() => askName(undefined, 'file')}
            >
              <RiFileAddLine />
            </IconButton>
            <IconButton
              testId="files-new-folder-button"
              label="New folder (Alt+Shift+N)"
              title={changeRefusal ?? (!list || failed ? 'Open a folder first.' : undefined)}
              disabled={changeRefusal !== undefined || !list || failed !== undefined}
              onClick={() => askName()}
            >
              <RiFolderAddLine />
            </IconButton>
            <UploadButton testId="files-upload-button" disabledReason={busy ?? (!list || failed ? 'Open a folder first.' : undefined)} onFiles={(files) => void startUpload(files)} />
          </div>
        </div>
        {list && !failed && list.entries.length > 0 ? (
          <div className="file-filter">
            <RiSearchLine aria-hidden />
            <input
              ref={filterInput}
              className="oc-sdk oc-sdk-input"
              data-testid="files-filter-input"
              aria-label="Filter files by name"
              placeholder="Filter files"
              spellCheck={false}
              autoCapitalize="off"
              autoComplete="off"
              value={filter}
              onChange={(event) => setFilter(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Escape' && filter !== '') {
                  event.preventDefault();
                  setFilter('');
                }
              }}
            />
            {filter !== '' ? (
              <IconButton
                testId="files-filter-clear-button"
                label="Clear filter"
                onClick={() => {
                  setFilter('');
                  filterInput.current?.focus();
                }}
              >
                <RiCloseLine />
              </IconButton>
            ) : null}
          </div>
        ) : null}
        {failed ? (
          <div className="file-list">
            <Message testId="files-error" icon={<RiErrorWarningLine className="error" />} title="Cannot open this folder" body={failed.message}>
              <Button testId="files-error-up-button" label="Go up one folder" onClick={() => void load(parentPath(failed.path))} />
              <Button testId="files-error-retry-button" label="Try again" variant="outline" onClick={() => void load(failed.path)} />
            </Message>
          </div>
        ) : list ? (
          <div
            // Each folder starts at its top.
            key={list.path}
            className="file-list"
            data-testid="files-list"
            data-dropping={isDropping}
            onDragOver={(event) => {
              if (drag(event)) setIsDropping(true);
            }}
            onDragLeave={(event) => {
              if (!(event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget))) setIsDropping(false);
            }}
            onDrop={drop}
            onFocus={(event) => {
              // One stop for Tab, or thousands of rows would lie between the list and what follows. The arrow keys move it.
              const line = event.target.closest('.file-line');
              if (!line) return;
              for (const stop of event.currentTarget.querySelectorAll<HTMLElement>('.file-line [tabindex="0"]')) stop.tabIndex = -1;
              for (const stop of line.querySelectorAll('button')) stop.tabIndex = 0;
            }}
            onKeyDown={(event) => {
              const step = navigationKey(event);
              const index = event.target instanceof HTMLElement ? event.target.closest('.file-line')?.querySelector<HTMLElement>('.file-row')?.dataset.index : undefined;
              if (!step || index === undefined) return;
              event.preventDefault();
              const next = moveListSelection(shownEntries.map((_, position) => ({ id: String(position) })), index, step);
              event.currentTarget.querySelector<HTMLElement>(`[data-index="${next}"]`)?.focus();
            }}
          >
            {list.entries.length === 0 ? (
              <Message testId="files-empty" icon={<RiFolderOpenLine />} title="This folder is empty" body="Drop files here, or choose them.">
                <UploadButton testId="files-empty-upload-button" hasText disabledReason={busy} onFiles={(files) => void startUpload(files)} />
              </Message>
            ) : null}
            {list.entries.length > 0 && shownEntries.length === 0 ? (
              <Message testId="files-no-matches" icon={<RiSearchLine />} title="No matches" body={`No files or folders match "${filter}".`} />
            ) : null}
            {shownEntries.map((entry, index) => (
              <div
                // Two names that are not UTF-8 can read the same, so the place is the key.
                key={index}
                className="file-line"
                data-kind={entry.kind}
                onContextMenu={(event) => {
                  event.preventDefault();
                  const origin = event.currentTarget.querySelector('button') ?? event.currentTarget;
                  // The menu key gives no position of its own.
                  openMenu(entry, index, event.clientX || event.clientY ? { x: event.clientX, y: event.clientY, origin } : below(origin));
                }}
                onKeyDown={(event) => {
                  if (event.key === 'F2') askName(entry);
                  else if (event.key === 'Delete') askDelete(entry, index);
                  else if (event.key === 'ContextMenu' || (event.shiftKey && event.key === 'F10')) openMenu(entry, index, below(event.currentTarget.querySelector('button') ?? event.currentTarget));
                  else return;
                  event.preventDefault();
                }}
              >
                <button
                  type="button"
                  className="file-row"
                  tabIndex={index === 0 ? 0 : -1}
                  aria-label={`${kindText(entry)} ${entry.name}`}
                  data-index={index}
                  data-testid={`files-row-${index}`}
                  title={entry.isLink ? `${entry.name}\nLink` : entry.name}
                  aria-disabled={entry.kind === 'other'}
                  onClick={() => open(entry, index)}
                  {...longPressMenu((x, y, origin) => openMenu(entry, index, { x, y, origin }))}
                >
                  {entry.kind === 'folder' ? <RiFolderLine /> : <RiFileLine />}
                  <span className="file-name">{entry.name}</span>
                  {entry.kind === 'file' ? <span className="file-size muted">{sizeText(entry.size)}</span> : null}
                </button>
                <span className="file-actions">
                  {entry.kind === 'file' ? (
                    <IconButton testId={`files-row-download-button-${index}`} label="Download" title={busy} tabIndex={index === 0 ? 0 : -1} disabled={busy !== undefined} onClick={() => save(entry, list.path)}>
                      <RiDownload2Line />
                    </IconButton>
                  ) : null}
                  <IconButton testId={`files-row-menu-button-${index}`} label="More actions" tabIndex={index === 0 ? 0 : -1} onClick={(event) => openMenu(entry, index, below(event.currentTarget))}>
                    <RiMoreFill />
                  </IconButton>
                </span>
              </div>
            ))}
            {list.more > 0 ? (
              <p className="file-more muted" data-testid="files-more">
                {list.more.toLocaleString('en')} more {list.more === 1 ? 'item is' : 'items are'} not shown.{filter !== '' ? ' The filter covers the items loaded here.' : ''}
              </p>
            ) : null}
          </div>
        ) : isLoading ? (
          <div className="file-list loading" data-testid="files-loading">
            <Spinner />
          </div>
        ) : isConnected ? null : (
          <Message testId="files-not-connected" icon={<RiFolderLine />} title="Not connected" body="Connect again to see the files." />
        )}
      </div>
      {file ? (
        <FileReader
          host={host}
          serverId={serverId}
          folder={file.folder}
          entry={file.entry}
          onBack={() => setFile(undefined)}
          onDownload={() => save(file.entry, file.folder)}
          downloadRefusal={busy}
          saveRefusal={busy}
          onDirtyChange={onDirtyChange}
          onSaved={(size) =>
            setList((current) =>
              current
                ? { ...current, entries: current.entries.map((entry) => (entry.name === file.entry.name ? { ...entry, size } : entry)) }
                : current,
            )
          }
        />
      ) : null}
      {menu ? <ContextMenu testId="files-menu" at={menu} onClose={closeMenu} /> : null}
      {placesAt ? (
        <PlacesMenu
          at={placesAt}
          bookmarks={bookmarks}
          recents={recents}
          label="Bookmarks and recent folders"
          emptyText="No bookmarks or recent folders yet."
          testIdPrefix="files-places"
          onOpen={openBookmark}
          onRecent={openRecent}
          onRemove={(path) => void changeBookmark(path, bookmarks.find((bookmark) => bookmark.path === path)?.kind ?? 'folder', false)}
          onClose={closePlaces}
        />
      ) : null}
      {saving ? <SaveDialog host={host} serverId={serverId} path={saving.path} name={saving.name} directory={directory} onClose={() => setSaving(undefined)} /> : null}
      {naming ? (
        <NameDialog
          testId={naming.entry ? 'files-rename' : naming.newKind === 'file' ? 'files-new-file' : 'files-new-folder'}
          title={naming.entry ? `Rename ${naming.entry.name}` : naming.newKind === 'file' ? 'New file' : 'New folder'}
          body={`In ${naming.folder} on ${serverName}.`}
          label={naming.entry ? 'New name' : 'Name'}
          confirmLabel={naming.entry ? 'Rename' : 'Create'}
          name={naming.entry?.name ?? ''}
          isFolder={naming.entry ? naming.entry.kind !== 'file' : naming.newKind !== 'file'}
          onSubmit={(name) => submitName(naming, name)}
          onLateFailure={(message) => void host.toast({ kind: 'error', message })}
          onClose={() => setNaming(undefined)}
        />
      ) : null}
      {deleting ? (
        <Dialog
          testId="files-delete"
          title={`Delete ${deleting.entry.kind === 'folder' && !deleting.entry.isLink ? 'the folder ' : ''}${deleting.entry.name}?`}
          body={deleteText(deleting.entry, serverName)}
          confirmLabel="Delete"
          isDestructive
          onCancel={() => setDeleting(undefined)}
          onConfirm={() => {
            setDeleting(undefined);
            remove(deleting);
          }}
        />
      ) : null}
      {asking ? (
        <Dialog
          testId="files-replace"
          title={asking.taken.length === 1 ? `Replace ${asking.taken[0]?.name}?` : `Replace ${asking.taken.length} files?`}
          body={
            asking.taken.length === 1
              ? `${asking.folder} already has a file with this name. Its content on the server will be lost.${asking.files.length > 1 ? ' The other files are uploaded as new.' : ''}`
              : `${asking.folder} already has files with these names. Their content on the server will be lost. Files not listed are uploaded as new.`
          }
          confirmLabel="Replace"
          isDestructive
          onCancel={() => setAsking(undefined)}
          onConfirm={() => {
            setAsking(undefined);
            send(asking.folder, asking.files, asking.taken);
          }}
        >
          {asking.taken.length > 1 ? (
            <ul className="replace-names">
              {asking.taken.slice(0, LISTED).map(({ name }) => (
                <li key={name}>{name}</li>
              ))}
              {asking.taken.length > LISTED ? <li className="muted">and {asking.taken.length - LISTED} more</li> : null}
            </ul>
          ) : null}
        </Dialog>
      ) : null}
    </div>
  );
}
