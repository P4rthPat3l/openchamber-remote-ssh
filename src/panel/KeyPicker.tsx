import { RiArrowUpLine, RiFileLine, RiFolderLine } from '@remixicon/react';
import { useEffect, useRef, useState } from 'react';
import type { LocalFilesAnswer } from '../contract.ts';
import { Dialog } from './Dialog.tsx';
import { Button, IconButton, Spinner } from './kit.tsx';
import { joinPath, parentPath } from './paths.ts';
import { messageOf, post, type Host } from './service.ts';

type Props = {
  host: Host;
  /** The key path in the form, whose folder the window opens in. */
  initialPath: string;
  onPick: (path: string) => void;
  onClose: () => void;
};

const displayPath = (path: string, home: string) => (path === home || path.startsWith(`${home}/`) ? `~${path.slice(home.length)}` : path);

/** Chooses a key file on the computer that runs OpenChamber. */
export function KeyPicker({ host, initialPath, onPick, onClose }: Props) {
  const [listing, setListing] = useState<LocalFilesAnswer>();
  const [asked, setAsked] = useState<string | null>(initialPath.trim() || null);
  const [selected, setSelected] = useState<string | null>(null);
  const [failure, setFailure] = useState<string>();
  const [isLoading, setIsLoading] = useState(false);
  const latest = useRef(0);

  const show = async (path: string | null) => {
    const request = ++latest.current;
    setAsked(path);
    setSelected(null);
    setIsLoading(true);
    setFailure(undefined);
    try {
      const answer = await post<LocalFilesAnswer>(host, '/local/files', { path });
      if (request !== latest.current) return;
      setListing(answer);
      setSelected(answer.selected);
      setAsked(answer.folder);
    } catch (error) {
      if (request !== latest.current) return;
      setFailure(messageOf(error));
    } finally {
      if (request === latest.current) setIsLoading(false);
    }
  };

  useEffect(() => {
    void show(initialPath.trim() || null);
    return () => {
      latest.current += 1;
    };
  }, []);

  const shown = listing?.folder ?? asked ?? '~';
  const picked = listing && selected !== null ? listing.entries.find((entry) => entry.kind === 'file' && entry.name === selected) : undefined;
  const chosenPath = listing && picked ? displayPath(joinPath(listing.folder, picked.name), listing.home) : null;
  let folderIndex = 0;
  let fileIndex = 0;
  const rows = (listing?.entries ?? []).map((entry) => ({
    entry,
    testId: entry.kind === 'folder' ? `key-picker-folder-${folderIndex++}` : `key-picker-file-${fileIndex++}`,
  }));
  return (
    <Dialog
      testId="server-form-key-picker"
      title="Choose a key file"
      body="On the computer that runs OpenChamber."
      confirmLabel="Use this key"
      confirmDisabled={!chosenPath || isLoading}
      onCancel={onClose}
      onConfirm={() => chosenPath && onPick(chosenPath)}
    >
      <div className="save-shortcuts">
        <Button testId="key-picker-home-button" label="Home folder" variant="outline" onClick={() => void show('~')} />
        {listing?.sshFolder ? <Button testId="key-picker-ssh-button" label="SSH folder" variant="outline" onClick={() => void show(listing.sshFolder)} /> : null}
      </div>
      <div className="save-box">
        <div className="save-folder">
          <IconButton testId="key-picker-up-button" label="Up one folder" disabled={!listing || listing.folder === '/'} onClick={() => listing && void show(parentPath(listing.folder))}>
            <RiArrowUpLine />
          </IconButton>
          <code data-testid="key-picker-path" title={shown}>
            {listing ? displayPath(shown, listing.home) : shown}
          </code>
        </div>
        {failure !== undefined ? (
          <p className="help error" role="alert" data-testid="key-picker-error">
            {failure}
          </p>
        ) : null}
        <div className="save-list" data-testid="key-picker-list">
          {!listing && failure === undefined ? <Spinner /> : null}
          {listing && failure === undefined && listing.entries.length === 0 ? <p className="help muted">No files or folders here.</p> : null}
          {rows.map(({ entry, testId }) =>
            entry.kind === 'folder' ? (
              <button
                key={testId}
                type="button"
                className="file-row"
                data-testid={testId}
                title={entry.name}
                onClick={() => listing && void show(joinPath(listing.folder, entry.name))}
              >
                <RiFolderLine />
                <span className="file-name">{entry.name}</span>
              </button>
            ) : (
              <button
                key={testId}
                type="button"
                className="file-row"
                data-testid={testId}
                title={entry.name}
                aria-pressed={selected === entry.name}
                onClick={() => setSelected(entry.name)}
              >
                <RiFileLine />
                <span className="file-name">{entry.name}</span>
              </button>
            ),
          )}
          {listing?.more ? (
            <p className="file-more muted" data-testid="key-picker-more">
              {listing.more.toLocaleString('en')} more {listing.more === 1 ? 'item is' : 'items are'} not shown.
            </p>
          ) : null}
        </div>
      </div>
    </Dialog>
  );
}
