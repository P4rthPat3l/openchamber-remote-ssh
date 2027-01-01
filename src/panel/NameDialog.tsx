import { useEffect, useRef, useState } from 'react';
import { Dialog } from './Dialog.tsx';
import { messageOf } from './service.ts';

type Props = {
  testId: string;
  title: string;
  /** Where the name will be. */
  body: string;
  label: string;
  confirmLabel: string;
  /** The name to start with. */
  name: string;
  /** Selects all of the name, where a file keeps its ending. */
  isFolder: boolean;
  inputTestId?: string;
  /** A rejection is shown under the field. */
  onSubmit: (name: string) => Promise<void>;
  /** A rejection that arrives after the window was closed. */
  onLateFailure: (message: string) => void;
  onClose: () => void;
};

/** Asks for the name of a file or folder. */
export function NameDialog({ testId, title, body, label, confirmLabel, name, isFolder, inputTestId, onSubmit, onLateFailure, onClose }: Props) {
  const [value, setValue] = useState(name);
  const [failure, setFailure] = useState<string>();
  const input = useRef<HTMLInputElement>(null);
  const isSending = useRef(false);
  const isClosed = useRef(false);
  useEffect(() => () => void (isClosed.current = true), []);

  useEffect(() => {
    const dot = name.lastIndexOf('.');
    input.current?.focus();
    input.current?.setSelectionRange(0, !isFolder && dot > 0 ? dot : input.current.value.length);
  }, []);

  const submit = async () => {
    if (isSending.current) return;
    isSending.current = true;
    try {
      await onSubmit(value);
      // Or a window opened since would be closed.
      if (!isClosed.current) onClose();
    } catch (error) {
      if (isClosed.current) return onLateFailure(messageOf(error));
      setFailure(messageOf(error));
      isSending.current = false;
    }
  };

  return (
    <Dialog testId={testId} title={title} body={body} confirmLabel={confirmLabel} onCancel={onClose} onConfirm={() => void submit()}>
      <label className="field">
        {label}
        <input
          ref={input}
          className="oc-sdk oc-sdk-input"
          data-testid={inputTestId ?? `${testId}-name-input`}
          aria-invalid={failure !== undefined}
          spellCheck={false}
          autoCapitalize="off"
          autoComplete="off"
          value={value}
          onChange={(event) => {
            setValue(event.target.value);
            setFailure(undefined);
          }}
          onKeyDown={(event) => {
            if (event.key !== 'Enter') return;
            event.preventDefault();
            void submit();
          }}
        />
        {failure !== undefined ? (
          <span className="help error" role="alert" data-testid={`${testId}-error`}>
            {failure}
          </span>
        ) : null}
      </label>
    </Dialog>
  );
}
