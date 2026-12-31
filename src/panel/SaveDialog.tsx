import { RiArrowUpLine, RiFolderAddLine, RiFolderLine } from '@remixicon/react';
import { useEffect, useRef, useState } from 'react';
import type { LocalAnswer } from '../contract.ts';
import { Dialog } from './Dialog.tsx';
import { Button, IconButton, Spinner } from './kit.tsx';
import { NameDialog } from './NameDialog.tsx';
import { messageOf, post, ServiceFailure, type Host } from './service.ts';

type Props = {
  host: Host;
  serverId: string;
  /** The remote file. */
  path: string;
  name: string;
  /** The open project folder. */
  directory: string | null;
  onClose: () => void;
};

/** Chooses a folder on the computer that runs OpenChamber, and starts the download. */
export function SaveDialog({ host, serverId, path, name, directory, onClose }: Props) {
  const [local, setLocal] = useState<LocalAnswer>();
  const [failure, setFailure] = useState<string>();
  /** The folder that has the name already, and what the service says about it. */
  const [taken, setTaken] = useState<{ folder: string; message: string }>();
  const [isNaming, setIsNaming] = useState(false);
  const latest = useRef(0);
  const isStarting = useRef(false);

  const show = (folder: string | null) => {
    const request = ++latest.current;
    post<LocalAnswer>(host, '/local/list', { folder }).then(
      (answer) => {
        if (request !== latest.current) return;
        setLocal(answer);
        setFailure(undefined);
      },
      (error) => request === latest.current && setFailure(messageOf(error)),
    );
  };
  useEffect(() => show(null), []);

  // The folder is passed in: the one on screen may have changed since the question was asked.
  const save = async (folder: string, isReplacing: boolean) => {
    if (isStarting.current) return;
    isStarting.current = true;
    try {
      await post(host, '/download/start', { id: serverId, path, folder, isReplacing });
      onClose();
    } catch (error) {
      if (error instanceof ServiceFailure && error.code === 'EXISTS') setTaken({ folder, message: error.message });
      else await host.toast({ kind: 'error', message: messageOf(error) });
    }
    isStarting.current = false;
  };

  if (taken) {
    return (
      <Dialog
        key="replace"
        testId="save-replace"
        title={`Replace ${name}?`}
        body={`${taken.message} Its content will be lost.`}
        confirmLabel="Replace"
        isDestructive
        onCancel={() => setTaken(undefined)}
        onConfirm={() => void save(taken.folder, true)}
      />
    );
  }
  const shortened = local && (local.folder === local.home || local.folder.startsWith(`${local.home}/`) ? `~${local.folder.slice(local.home.length)}` : local.folder);
  const within = (folder: string, name: string) => `${folder === '/' ? '' : folder}/${name}`;
  return (
    <>
      <Dialog key="save" testId="save" title={`Save ${name}`} body="Choose a folder on the computer that runs OpenChamber." confirmLabel="Save here" onCancel={onClose} onConfirm={() => local && void save(local.folder, false)}>
        <div className="save-shortcuts">
          <Button testId="save-downloads-button" label="Downloads" variant="outline" onClick={() => local && show(local.downloads)} />
          {directory ? <Button testId="save-project-button" label="Project folder" variant="outline" onClick={() => show(directory)} /> : null}
        </div>
        <div className="save-box">
          <div className="save-folder">
            <IconButton testId="save-up-button" label="Up one folder" disabled={!local || local.folder === '/'} onClick={() => local && show(local.folder.slice(0, local.folder.lastIndexOf('/')) || '/')}>
              <RiArrowUpLine />
            </IconButton>
            <code data-testid="save-folder" title={local?.folder}>
              {shortened}
            </code>
            <IconButton testId="save-new-folder-button" label="New folder" disabled={!local} onClick={() => setIsNaming(true)}>
              <RiFolderAddLine />
            </IconButton>
          </div>
          {failure !== undefined ? (
            <p className="help error" role="alert" data-testid="save-error">
              {failure}
            </p>
          ) : null}
          <div className="save-list" data-testid="save-list">
            {!local && failure === undefined ? <Spinner /> : null}
            {local?.folders.length === 0 ? <p className="help muted">No folders here.</p> : null}
            {local?.folders.map((folder, index) => (
              <button key={folder} type="button" className="file-row" data-testid={`save-folder-${index}`} title={folder} onClick={() => show(within(local.folder, folder))}>
                <RiFolderLine />
                <span className="file-name">{folder}</span>
              </button>
            ))}
          </div>
        </div>
      </Dialog>
      {isNaming && local ? (
        <NameDialog
          testId="save-new-folder"
          title="New folder"
          body={`In ${shortened} on the computer that runs OpenChamber.`}
          label="Name"
          confirmLabel="Create"
          name=""
          isFolder
          onSubmit={async (name) => {
            await post(host, '/local/folder', { folder: local.folder, name });
            // It is where the file is meant to go.
            show(within(local.folder, name));
          }}
          onLateFailure={(message) => void host.toast({ kind: 'error', message })}
          onClose={() => setIsNaming(false)}
        />
      ) : null}
    </>
  );
}
