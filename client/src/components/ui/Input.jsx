import { useId } from 'react';

export function Input({ label, error, ...props }) {
  const id = useId();
  return (
    <div className="field">
      {label && <label htmlFor={id}>{label}</label>}
      <input id={id} aria-invalid={Boolean(error)} {...props} />
      {error && <p className="field-error">{error}</p>}
    </div>
  );
}
