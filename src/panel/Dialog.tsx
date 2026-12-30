import { useEffect, useId, useLayoutEffect, useRef, type ReactNode } from 'react';
import { Button } from './kit.tsx';

/** The frame has no `confirm()`, so every question is drawn here. */
export function Dialog(props: {
  testId: string;
  title: string;
  body?: string;
  children?: ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  isDestructive?: boolean;
  confirmDisabled?: boolean;
  extraAction?: { label: string; testId: string; onClick: () => void; isDestructive?: boolean };
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => ref.current?.showModal(), []);
  // Closed before it is removed, so the focus goes back to where it was.
  useLayoutEffect(() => {
    const dialog = ref.current;
    return () => dialog?.close();
  }, []);
  return (
    <dialog className="dialog" ref={ref} aria-labelledby={`${id}-title`} aria-describedby={props.body === undefined ? undefined : `${id}-body`} data-testid={props.testId} onCancel={props.onCancel}>
      <p className="dialog-title" id={`${id}-title`}>
        {props.title}
      </p>
      {props.body === undefined ? null : (
        <p className="dialog-body" id={`${id}-body`}>
          {props.body}
        </p>
      )}
      {props.children}
      <div className="dialog-actions">
        {props.extraAction ? (
          <Button
            testId={props.extraAction.testId}
            label={props.extraAction.label}
            variant={props.extraAction.isDestructive ? 'destructive' : 'outline'}
            onClick={props.extraAction.onClick}
          />
        ) : null}
        <Button testId={`${props.testId}-cancel-button`} label={props.cancelLabel ?? 'Cancel'} variant="outline" onClick={props.onCancel} />
        <Button testId={`${props.testId}-confirm-button`} label={props.confirmLabel} variant={props.isDestructive ? 'destructive' : 'default'} disabled={props.confirmDisabled} onClick={props.onConfirm} />
      </div>
    </dialog>
  );
}
