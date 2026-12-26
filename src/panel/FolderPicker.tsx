import { RiArrowUpLine, RiFolderLine } from '@remixicon/react';
import { useEffect, useRef, useState } from 'react';
import type { ListAnswer } from '../contract.ts';
import { Dialog } from './Dialog.tsx';
import { Button, IconButton, Spinner } from './kit.tsx';
import { joinPath, parentPath } from './paths.ts';
import { messageOf, post, ServiceFailure, type Host } from './service.ts';

type Props = {
  host: Host;
  probe: string;
  hostName: string;
  user: string;
  initialFolder: string;
  onPick: (path: string) => void;
  onStale: () => void;
  onClose: () => void;
};

/** Chooses a folder on the server over the form's test connection. */
export function FolderPicker({ host, probe, hostName, user, initialFolder, onPick, onStale, onClose }: Props) {
  const [list, setList] = useState<ListAnswer>();
  const [asked, setAsked] = useState(initialFolder || '~');
  const [failure, setFailure] = useState<string>();
  const [isLoading, setIsLoading] = useState(false);
  const latest = useRef(0);

  const show = async (folder: string) => {
    const request = ++latest.current;
    const path = folder || '~';
    setAsked(path);
    setIsLoading(true);
    try {
      const answer = await post<ListAnswer>(host, '/probe/list', { probe, path });
      if (request !== latest.current) return;
      setList(answer);
      setFailure(undefined);
    } catch (error) {
      if (request !== latest.current) return;
      if (error instanceof ServiceFailure && error.code === 'STALE') {
        onStale();
        setFailure('This test connection has ended. Close this window and press Browse folders again.');
      } else setFailure(messageOf(error));
    } finally {
      if (request === latest.current) setIsLoading(false);
    }
  };

  useEffect(() => {
    void show(initialFolder || '~');
    return () => {
      latest.current += 1;
    };
  }, []);

  const shown = list?.path ?? asked;
  const folders = list?.entries.filter(({ kind }) => kind === 'folder') ?? [];
  return (
    <Dialog
      testId="server-form-folder-picker"
      title="Choose a folder"
      body={`On ${hostName} as ${user}.`}
      confirmLabel="Use this folder"
      confirmDisabled={!list || isLoading}
      onCancel={onClose}
      onConfirm={() => list && onPick(list.path)}
    >
      <div className="save-shortcuts">
        <Button testId="folder-picker-home-button" label="Home folder" variant="outline" onClick={() => void show('~')} />
      </div>
      <div className="save-box">
        <div className="save-folder">
          <IconButton testId="folder-picker-up-button" label="Up one folder" disabled={!list || list.path === '/'} onClick={() => list && void show(parentPath(list.path))}>
            <RiArrowUpLine />
          </IconButton>
          <code data-testid="folder-picker-path" title={shown}>
            {shown}
          </code>
        </div>
        {failure !== undefined ? (
          <p className="help error" role="alert" data-testid="folder-picker-error">
            {failure}
          </p>
        ) : null}
        <div className="save-list" data-testid="folder-picker-list">
          {!list && failure === undefined ? <Spinner /> : null}
          {list && folders.length === 0 ? <p className="help muted">No folders here.</p> : null}
          {folders.map((entry, index) => (
            <button key={index} type="button" className="file-row" data-testid={`folder-picker-folder-${index}`} title={entry.name} onClick={() => list && void show(joinPath(list.path, entry.name))}>
              <RiFolderLine />
              <span className="file-name">{entry.name}</span>
            </button>
          ))}
          {list?.more ? (
            <p className="file-more muted" data-testid="folder-picker-more">
              {list.more.toLocaleString('en')} more {list.more === 1 ? 'item is' : 'items are'} not shown.
            </p>
          ) : null}
        </div>
      </div>
    </Dialog>
  );
}
