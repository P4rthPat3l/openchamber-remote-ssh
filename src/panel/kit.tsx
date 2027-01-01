import { mountButton, mountCheckbox, mountSpinner, type ButtonProps, type CheckboxProps, type Handle } from '@openchamber/sdk/ui';
import { useLayoutEffect, useRef, type MouseEvent, type ReactNode } from 'react';

/** Mounts an SDK control once, then passes new props to it. */
function useKit<Props>(mount: (root: Element, props: Props) => Handle<Props>, props: Props) {
  const ref = useRef<HTMLSpanElement>(null);
  const handle = useRef<Handle<Props>>(null);
  useLayoutEffect(() => {
    if (!ref.current) return;
    const mounted = mount(ref.current, props);
    handle.current = mounted;
    return () => mounted.dispose();
    // Later props go through `update`, so mounting happens once.
  }, [mount]);
  useLayoutEffect(() => handle.current?.update(props));
  return ref;
}

type TestId = { testId: string };

export function Button({ testId, ...props }: ButtonProps & TestId) {
  return <span className="kit" data-testid={testId} ref={useKit(mountButton, { size: 'sm', ...props })} />;
}

export function Checkbox({ testId, ...props }: CheckboxProps & TestId) {
  return <span className="kit" data-testid={testId} ref={useKit(mountCheckbox, props)} />;
}

export function Spinner() {
  return <span className="kit" ref={useKit(mountSpinner, {})} />;
}

/** The kit's button takes only a text label, so an icon button borrows its classes to get the same look. */
export function IconButton(
  props: TestId & { label: string; title?: string; tabIndex?: number; disabled?: boolean; isPressed?: boolean; onClick: (event: MouseEvent<HTMLButtonElement>) => void; children: ReactNode },
) {
  return (
    <button
      type="button"
      className="oc-sdk oc-sdk-btn icon-button"
      data-variant="ghost"
      data-size="sm"
      data-testid={props.testId}
      aria-label={props.label}
      aria-pressed={props.isPressed}
      title={props.title}
      tabIndex={props.tabIndex}
      disabled={props.disabled}
      onClick={props.onClick}
    >
      {props.children}
    </button>
  );
}

/** A centred message with an icon and the next actions. */
export function Message(props: TestId & { icon: ReactNode; title: string; body: string; children?: ReactNode; details?: ReactNode }) {
  return (
    <div className="message" data-testid={props.testId}>
      {props.icon}
      <p className="message-title">{props.title}</p>
      <p className="message-body">{props.body}</p>
      {props.details}
      {props.children ? <div className="message-actions">{props.children}</div> : null}
    </div>
  );
}

export function Fingerprint({ label, value }: { label?: string; value: string }) {
  return (
    <div className="fingerprint">
      {label ? <span>{label}</span> : null}
      <code>{value}</code>
    </div>
  );
}
