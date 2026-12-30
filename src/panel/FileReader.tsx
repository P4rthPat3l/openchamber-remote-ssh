import { RiArrowLeftLine, RiErrorWarningLine, RiFileLine } from '@remixicon/react';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { FileAnswer, FileEntry, FileSaveAnswer } from '../contract.ts';
import { Dialog } from './Dialog.tsx';
import { Button, IconButton, Message, Spinner } from './kit.tsx';
import { messageOf, post, sendBytes, ServiceFailure, type Host } from './service.ts';

const MAX_EDIT = 1_048_576;
const encoder = new TextEncoder();

export function sizeText(bytes: number): string {
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const power = Math.min(units.length - 1, Math.floor(Math.log2(bytes || 1) / 10));
  const value = bytes / 1024 ** power;
  return `${power > 0 && value < 10 ? value.toFixed(1) : Math.round(value)} ${units[power]}`;
}

type EditableEnding = 'lf' | 'crlf' | 'none';

function editableEndingOf(file: FileAnswer | undefined): EditableEnding | null {
  if (file?.kind !== 'text') return null;
  return file.lineEnding === 'lf' || file.lineEnding === 'crlf' || file.lineEnding === 'none' ? file.lineEnding : null;
}

/** A text box holds Unix line breaks, so CRLF is shown as LF and put back when saved. */
const toEditorText = (text: string) => text.replaceAll('\r\n', '\n').replaceAll('\r', '\n');

function lineNumbersOf(text: string): string {
  // The last line break ends a line and starts none.
  const count = text.split('\n').length - (text.endsWith('\n') ? 1 : 0);
  return Array.from({ length: count }, (_, index) => index + 1).join('\n');
}

type Props = {
  host: Host;
  serverId: string;
  folder: string;
  entry: FileEntry;
  onBack: () => void;
  onDownload: () => void;
  downloadRefusal?: string;
  saveRefusal?: string;
  onDirtyChange?: (name: string | null) => void;
  onSaved?: (size: number) => void;
};

export function FileReader({ host, serverId, folder, entry, onBack, onDownload, downloadRefusal, saveRefusal, onDirtyChange, onSaved }: Props) {
  const [file, setFile] = useState<FileAnswer>();
  const [failure, setFailure] = useState<string>();
  const [draft, setDraft] = useState('');
  const [savedText, setSavedText] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [saveFailure, setSaveFailure] = useState<string>();
  /** The server's message when the file changed since it was opened. */
  const [conflict, setConflict] = useState<string>();
  const [askingLeave, setAskingLeave] = useState(false);
  const header = useRef<HTMLDivElement>(null);
  const numberColumn = useRef<HTMLPreElement>(null);
  const path = `${folder === '/' ? '' : folder}/${entry.name}`;
  const editableEnding = editableEndingOf(file);
  const isDirty = editableEnding !== null && draft !== savedText;
  const numberText = useMemo(() => lineNumbersOf(draft), [draft]);

  const applyFile = (answer: FileAnswer) => {
    setFile(answer);
    setSaveFailure(undefined);
    setConflict(undefined);
    if (answer.kind === 'text') {
      const text = toEditorText(answer.text);
      setDraft(text);
      setSavedText(text);
    }
  };

  const load = () => {
    setFailure(undefined);
    post<FileAnswer>(host, '/files/read', { id: serverId, path }).then(applyFile, (error) => {
      // The session ended just now, so there is nothing to show.
      if (error instanceof ServiceFailure && error.code === 'STALE') onBack();
      else setFailure(messageOf(error));
    });
  };
  useEffect(load, []);
  useLayoutEffect(() => {
    if (document.hasFocus()) header.current?.querySelector('button')?.focus();
  }, []);

  useEffect(() => {
    onDirtyChange?.(isDirty ? entry.name : null);
    return () => onDirtyChange?.(null);
  }, [isDirty, entry.name, onDirtyChange]);

  useEffect(() => {
    if (!isDirty) return;
    const stay = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', stay);
    return () => window.removeEventListener('beforeunload', stay);
  }, [isDirty]);

  const save = async (overwrite = false): Promise<boolean> => {
    if (!file || file.kind !== 'text' || editableEnding === null || isSaving) return false;
    if (saveRefusal !== undefined) {
      setSaveFailure(saveRefusal);
      return false;
    }
    const bytes = encoder.encode(draft);
    if (bytes.length > MAX_EDIT) {
      setSaveFailure('Files up to 1 MB can be saved here.');
      return false;
    }
    const snapshot = draft;
    setIsSaving(true);
    setSaveFailure(undefined);
    try {
      const answer = await sendBytes<FileSaveAnswer>(
        host,
        '/files/save',
        {
          id: serverId,
          path,
          version: file.version,
          lineEnding: editableEnding,
          bom: file.hasBom ? '1' : '0',
          overwrite: overwrite ? '1' : '0',
        },
        bytes,
      );
      setSavedText(snapshot);
      setFile((previous) => (previous?.kind === 'text' ? { ...previous, size: answer.size, version: answer.version } : previous));
      setConflict(undefined);
      onSaved?.(answer.size);
      return true;
    } catch (error) {
      if (error instanceof ServiceFailure && error.code === 'CONFLICT') setConflict(error.message);
      else setSaveFailure(messageOf(error));
      return false;
    } finally {
      setIsSaving(false);
    }
  };

  const saveAndLeave = () => {
    setAskingLeave(false);
    void save().then((isSaved) => {
      if (isSaved) onBack();
    });
  };

  const reload = async () => {
    setConflict(undefined);
    try {
      const answer = await post<FileAnswer>(host, '/files/read', { id: serverId, path });
      applyFile(answer);
    } catch (error) {
      if (error instanceof ServiceFailure && error.code === 'STALE') onBack();
      else setSaveFailure(messageOf(error));
    }
  };

  const leave = () => {
    if (editableEnding !== null && isDirty) setAskingLeave(true);
    else onBack();
  };

  const download = (testId: string) => (
    <span title={downloadRefusal}>
      <Button testId={testId} label="Download" disabled={downloadRefusal !== undefined} onClick={onDownload} />
    </span>
  );

  const status = editableEnding !== null ? (isSaving ? 'Saving…' : isDirty ? 'Unsaved changes' : 'Saved') : file ? 'Read only' : '';
  const readOnlyReason =
    file?.kind === 'text' && editableEnding === null
      ? file.lineEnding === 'cr'
        ? 'This file has old Mac line endings, which cannot be kept when editing here.'
        : 'This file mixes line endings, which cannot be kept when editing here.'
      : undefined;
  const saveTitle = saveRefusal ?? (isSaving ? 'Saving…' : isDirty ? undefined : 'No unsaved changes.');

  return (
    <div
      className="layer"
      data-testid="file-reader"
      onKeyDown={(event) => {
        if (editableEnding === null) return;
        if ((event.ctrlKey || event.metaKey) && !event.altKey && event.code === 'KeyS') {
          event.preventDefault();
          if (!askingLeave && conflict === undefined && isDirty && !isSaving && saveRefusal === undefined) void save();
        }
      }}
    >
      <div className="file-header" ref={header}>
        <IconButton testId="file-back-button" label="Back to the folder" disabled={isSaving} onClick={leave}>
          <RiArrowLeftLine />
        </IconButton>
        <h2 title={entry.name}>{entry.name}</h2>
        <span className={isDirty ? 'unsaved' : 'muted'} data-testid="file-status" title={readOnlyReason}>
          {status}
        </span>
      </div>
      <div className="file-place" title={folder}>
        <span className="muted">
          {folder} · {sizeText(file?.size ?? entry.size)}
        </span>
        <span className="file-buttons">
          {editableEnding !== null ? (
            <span title={saveTitle}>
              <Button testId="file-save-button" label="Save" disabled={!isDirty || isSaving || saveRefusal !== undefined} onClick={() => void save()} />
            </span>
          ) : null}
          {download('file-download-button')}
        </span>
      </div>
      {saveFailure !== undefined ? (
        <p className="file-save-error error" role="alert" data-testid="file-save-error">
          {saveFailure}
        </p>
      ) : null}
      {failure !== undefined ? (
        <Message testId="file-error" icon={<RiErrorWarningLine className="error" />} title="Cannot open this file" body={failure}>
          <Button testId="file-error-retry-button" label="Try again" variant="outline" onClick={load} />
        </Message>
      ) : !file ? (
        <div className="file-list loading" data-testid="file-loading">
          <Spinner />
        </div>
      ) : editableEnding !== null ? (
        <div className="file-text file-edit" data-testid="file-text">
          <pre className="file-numbers" aria-hidden ref={numberColumn}>
            {numberText}
          </pre>
          <textarea
            className="file-area"
            data-testid="file-editor-input"
            aria-label={`Edit ${entry.name}`}
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            wrap="off"
            readOnly={isSaving}
            value={draft}
            onChange={(event) => {
              setDraft(event.target.value);
              setSaveFailure(undefined);
            }}
            onScroll={(event) => {
              if (numberColumn.current) numberColumn.current.scrollTop = event.currentTarget.scrollTop;
            }}
          />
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
      {askingLeave ? (
        <Dialog
          testId="file-unsaved"
          title={`Save changes to ${entry.name}?`}
          body="Your changes are not on the server yet."
          confirmLabel="Save"
          cancelLabel="Keep editing"
          confirmDisabled={isSaving}
          extraAction={{
            label: 'Discard changes',
            testId: 'file-unsaved-discard-button',
            isDestructive: true,
            onClick: () => {
              setAskingLeave(false);
              onBack();
            },
          }}
          onCancel={() => setAskingLeave(false)}
          onConfirm={saveAndLeave}
        />
      ) : null}
      {conflict !== undefined ? (
        <Dialog
          testId="file-conflict"
          title={`${entry.name} changed on the server`}
          body={`${conflict} Reload to discard your changes and open the server's newer copy, or overwrite it with yours.`}
          confirmLabel="Overwrite"
          cancelLabel="Keep editing"
          isDestructive
          extraAction={{
            label: 'Reload',
            testId: 'file-conflict-reload-button',
            onClick: () => void reload(),
          }}
          onCancel={() => setConflict(undefined)}
          onConfirm={() => {
            setConflict(undefined);
            void save(true);
          }}
        />
      ) : null}
    </div>
  );
}

/** Read-only text: one for a file whose line endings cannot be kept, such as a mixed one. */
function FileText({ text }: { text: string }) {
  const numbers = useMemo(() => lineNumbersOf(text), [text]);
  return (
    <div className="file-text" data-testid="file-text" tabIndex={0}>
      <pre className="file-numbers" aria-hidden>
        {numbers}
      </pre>
      <pre data-testid="file-content">{text}</pre>
    </div>
  );
}
