import { RiArrowLeftLine, RiErrorWarningLine, RiFileLine } from '@remixicon/react';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { FileAnswer, FileEntry } from '../contract.ts';
import { Button, IconButton, Message, Spinner } from './kit.tsx';
import { messageOf, post, ServiceFailure, type Host } from './service.ts';

export function sizeText(bytes: number): string {
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const power = Math.min(units.length - 1, Math.floor(Math.log2(bytes || 1) / 10));
  const value = bytes / 1024 ** power;
  return `${power > 0 && value < 10 ? value.toFixed(1) : Math.round(value)} ${units[power]}`;
}

type Props = { host: Host; serverId: string; folder: string; entry: FileEntry; onBack: () => void; onDownload: () => void; downloadRefusal?: string };

export function FileReader({ host, serverId, folder, entry, onBack, onDownload, downloadRefusal }: Props) {
  const [file, setFile] = useState<FileAnswer>();
  const [failure, setFailure] = useState<string>();
  const header = useRef<HTMLDivElement>(null);

  const load = () => {
    setFailure(undefined);
    post<FileAnswer>(host, '/files/read', { id: serverId, path: `${folder === '/' ? '' : folder}/${entry.name}` }).then(setFile, (error) => {
      // The session ended just now, so there is nothing to show.
      if (error instanceof ServiceFailure && error.code === 'STALE') onBack();
      else setFailure(messageOf(error));
    });
  };
  useEffect(load, []);
  useLayoutEffect(() => {
    if (document.hasFocus()) header.current?.querySelector('button')?.focus();
  }, []);

  const download = (testId: string) => (
    <span title={downloadRefusal}>
      <Button testId={testId} label="Download" disabled={downloadRefusal !== undefined} onClick={onDownload} />
    </span>
  );

  return (
    <div className="layer" data-testid="file-reader">
      <div className="file-header" ref={header}>
        <IconButton testId="file-back-button" label="Back to the folder" onClick={onBack}>
          <RiArrowLeftLine />
        </IconButton>
        <h2 title={entry.name}>{entry.name}</h2>
        <span className="muted">Read only</span>
      </div>
      <div className="file-place" title={folder}>
        <span className="muted">
          {folder} · {sizeText(file?.size ?? entry.size)}
        </span>
        {download('file-download-button')}
      </div>
      {failure !== undefined ? (
        <Message testId="file-error" icon={<RiErrorWarningLine className="error" />} title="Cannot open this file" body={failure}>
          <Button testId="file-error-retry-button" label="Try again" variant="outline" onClick={load} />
        </Message>
      ) : !file ? (
        <div className="file-list loading" data-testid="file-loading">
          <Spinner />
        </div>
      ) : file.kind === 'text' ? (
        <FileText text={file.text} />
      ) : file.kind === 'large' ? (
        <Message testId="file-large" icon={<RiFileLine />} title="This file is too large to show here" body={`It is ${sizeText(file.size)}. Files up to 1 MB open here.`}>
          {download('file-large-download-button')}
        </Message>
      ) : (
        <Message testId="file-binary" icon={<RiFileLine />} title="This is not a text file" body={`It is ${sizeText(file.size)}.`}>
          {download('file-binary-download-button')}
        </Message>
      )}
    </div>
  );
}

/** Two blocks of text, because an element for each line would be too slow for a long file. */
function FileText({ text }: { text: string }) {
  const numbers = useMemo(() => {
    // The last line break ends a line and starts none.
    const count = text.split('\n').length - (text.endsWith('\n') ? 1 : 0);
    return Array.from({ length: count }, (_, index) => index + 1).join('\n');
  }, [text]);
  return (
    <div className="file-text" data-testid="file-text" tabIndex={0}>
      <pre className="file-numbers" aria-hidden>
        {numbers}
      </pre>
      <pre data-testid="file-content">{text}</pre>
    </div>
  );
}
