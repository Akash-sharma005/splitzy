import { useId } from 'react';

export function Input({ label, error, hint, ...props }) {
  const id = useId();
  const note = error || hint;
  return (
    <div className="ui-field">
      {label && <label htmlFor={id}>{label}</label>}
      <input
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={note ? `${id}-note` : undefined}
        {...props}
      />
      {note && (
        <p id={`${id}-note`} className={error ? 'ui-field-error' : 'ui-field-hint'}>
          {note}
        </p>
      )}
    </div>
  );
}
