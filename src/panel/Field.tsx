import { RiArrowDownSLine } from '@remixicon/react';
import { useId, useState, type KeyboardEvent, type ReactNode } from 'react';
import { Checkbox } from './kit.tsx';

type Suggestion = { id: string; title: string; detail?: string; isDisabled?: boolean };

type FieldProps = {
  testId: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  help?: string;
  mistake?: string;
  isSecret?: boolean;
  isNumber?: boolean;
  hasFocus?: boolean;
  onEnter?: () => void;
  /** Offered under the field while it has the focus. */
  suggestions?: Suggestion[];
  onPick?: (id: string) => void;
  /** A control at the right end of the field. */
  trailing?: ReactNode;
};

export function Field(props: FieldProps) {
  const id = useId();
  const [isOpen, setIsOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const suggestions = isOpen ? (props.suggestions ?? []) : [];
  const note = props.mistake ?? props.help;
  const pick = (suggestion: Suggestion | undefined) => {
    if (!suggestion || suggestion.isDisabled) return;
    props.onPick?.(suggestion.id);
    setIsOpen(false);
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      if (!props.suggestions) return;
      event.preventDefault();
      setIsOpen(true);
      const step = event.key === 'ArrowDown' ? 1 : -1;
      setActive((previous) => Math.max(0, Math.min((props.suggestions ?? []).length - 1, previous + step)));
    } else if (event.key === 'Escape' && suggestions.length > 0) {
      event.preventDefault();
      setIsOpen(false);
    } else if (event.key === 'Enter') {
      if (suggestions[active]) pick(suggestions[active]);
      else props.onEnter?.();
    }
  };
  return (
    <div className="field">
      <label htmlFor={`${id}-input`}>{props.label}</label>
      <div className="field-box">
        <input
          id={`${id}-input`}
          className="oc-sdk oc-sdk-input"
          type={props.isSecret ? 'password' : 'text'}
          inputMode={props.isNumber ? 'numeric' : undefined}
          spellCheck={false}
          autoCapitalize="off"
          autoComplete="off"
          autoFocus={props.hasFocus}
          data-testid={`${props.testId}-input`}
          placeholder={props.placeholder}
          value={props.value}
          aria-invalid={props.mistake !== undefined}
          aria-describedby={note ? `${id}-note` : undefined}
          role={props.suggestions ? 'combobox' : undefined}
          aria-expanded={props.suggestions ? suggestions.length > 0 : undefined}
          aria-controls={props.suggestions ? `${id}-list` : undefined}
          aria-activedescendant={suggestions[active] ? `${id}-${active}` : undefined}
          onChange={(event) => {
            props.onChange(event.target.value);
            setIsOpen(true);
            setActive(-1);
          }}
          onFocus={() => setIsOpen(true)}
          onBlur={() => setIsOpen(false)}
          onKeyDown={onKeyDown}
        />
        {props.suggestions ? <RiArrowDownSLine aria-hidden /> : null}
        {props.trailing}
        {suggestions.length > 0 ? (
          <div
            className="oc-sdk oc-sdk-popup suggestions"
            role="listbox"
            id={`${id}-list`}
            aria-label={props.label}
            // The field keeps the focus, or the list would close before the click.
            onMouseDown={(event) => event.preventDefault()}
          >
            {suggestions.map((suggestion, index) => (
              <div
                key={suggestion.id}
                id={`${id}-${index}`}
                className="suggestion"
                role="option"
                aria-selected={index === active}
                ref={index === active ? (element) => element?.scrollIntoView({ block: 'nearest' }) : undefined}
                aria-disabled={suggestion.isDisabled}
                data-testid={`${props.testId}-suggestion-${suggestion.id}`}
                onClick={() => pick(suggestion)}
              >
                <span>{suggestion.title}</span>
                {suggestion.detail ? <span className="muted">{suggestion.detail}</span> : null}
              </div>
            ))}
          </div>
        ) : null}
      </div>
      {note ? (
        <span className={props.mistake ? 'help error' : 'help muted'} id={`${id}-note`} data-testid={props.mistake ? `${props.testId}-error` : undefined}>
          {note}
        </span>
      ) : null}
    </div>
  );
}

/** The password or passphrase, and whether to save it. */
export function SecretField(props: Pick<FieldProps, 'testId' | 'label' | 'value' | 'onChange' | 'placeholder' | 'help' | 'mistake' | 'hasFocus' | 'onEnter'> & {
  noun: 'password' | 'passphrase';
  isSaved: boolean;
  canSave: boolean;
  onSavedChange: (isSaved: boolean) => void;
  hideSave?: boolean;
}) {
  const { noun, isSaved, canSave, onSavedChange, hideSave, ...field } = props;
  return (
    <>
      <Field {...field} isSecret />
      {hideSave ? null : (
        <Checkbox
          testId={`${props.testId}-save-checkbox`}
          label={`Save ${noun}`}
          checked={isSaved && canSave}
          disabled={!canSave}
          description={canSave ? undefined : 'Install libsecret-tools to save passwords.'}
          onChange={onSavedChange}
        />
      )}
    </>
  );
}

export function SelectField(props: {
  testId: string;
  label: string;
  value: string;
  options: { value: string; label: string; isDisabled?: boolean }[];
  onChange: (value: string) => void;
  help?: string;
  mistake?: string;
}) {
  const id = useId();
  const note = props.mistake ?? props.help;
  return (
    <div className="field">
      <label htmlFor={`${id}-select`}>{props.label}</label>
      <div className="field-box">
        <select
          id={`${id}-select`}
          className="oc-sdk oc-sdk-input"
          data-testid={`${props.testId}-select`}
          value={props.value}
          aria-invalid={props.mistake !== undefined}
          aria-describedby={note ? `${id}-note` : undefined}
          onChange={(event) => props.onChange(event.target.value)}
        >
          {props.options.map((option) => (
            <option key={option.value} value={option.value} disabled={option.isDisabled}>
              {option.label}
            </option>
          ))}
        </select>
      </div>
      {note ? (
        <span className={props.mistake ? 'help error' : 'help muted'} id={`${id}-note`} data-testid={props.mistake ? `${props.testId}-error` : undefined}>
          {note}
        </span>
      ) : null}
    </div>
  );
}

/** Two choices beside each other. */
export function Switch<Value extends string>(props: {
  testId: string;
  label: string;
  value: Value;
  options: { value: Value; label: string; isDisabled?: boolean }[];
  onChange: (value: Value) => void;
}) {
  const name = useId();
  return (
    <fieldset className="field">
      <legend>{props.label}</legend>
      <div className="switch">
        {props.options.map((option) => (
          <label key={option.value}>
            <input
              type="radio"
              name={name}
              data-testid={`${props.testId}-${option.value}`}
              checked={props.value === option.value}
              disabled={option.isDisabled}
              onChange={() => props.onChange(option.value)}
            />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
