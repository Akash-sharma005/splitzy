import { forwardRef, useId, useState } from 'react';
import { useSlow } from '../../../hooks/useSlow.js';

/** Label + input + hint/error, wired for screen readers. Works with react-hook-form's register. */
export const TextField = forwardRef(function TextField(
  { label, hint, error, optional, aside, className = '', ...props },
  ref,
) {
  const id = useId();
  const describedBy = error ? `${id}-err` : hint ? `${id}-hint` : undefined;
  return (
    <div className={className}>
      <div className="mb-1.5 flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-[14px] font-semibold">
          {label}
          {optional && <span className="ml-1 font-normal text-[#5c667a]">(optional)</span>}
        </label>
        {aside}
      </div>
      {props.children ?? (
        <input
          ref={ref}
          id={id}
          className="auth-input"
          aria-invalid={error ? 'true' : 'false'}
          aria-describedby={describedBy}
          {...props}
        />
      )}
      <FieldMessage id={id} error={error} hint={hint} />
    </div>
  );
});

function FieldMessage({ id, error, hint }) {
  if (error)
    return (
      <p id={`${id}-err`} className="mt-1.5 text-[13px] font-medium text-[#dc2626]">
        {error}
      </p>
    );
  if (hint)
    return (
      <p id={`${id}-hint`} className="mt-1.5 text-[13px] text-[#5c667a]">
        {hint}
      </p>
    );
  return null;
}

/** Password input with a show/hide button. `below` renders under the input (strength meter). */
export const PasswordField = forwardRef(function PasswordField(
  { label, error, hint, aside, below, ...props },
  ref,
) {
  const id = useId();
  const [shown, setShown] = useState(false);
  const describedBy = error ? `${id}-err` : hint ? `${id}-hint` : undefined;
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-[14px] font-semibold">
          {label}
        </label>
        {aside}
      </div>
      <div className="relative">
        <input
          ref={ref}
          id={id}
          type={shown ? 'text' : 'password'}
          className="auth-input pr-12"
          aria-invalid={error ? 'true' : 'false'}
          aria-describedby={describedBy}
          {...props}
        />
        <button
          type="button"
          onClick={() => setShown((s) => !s)}
          className="absolute top-1/2 right-2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-lg text-[#5c667a] hover:bg-[#f1f4f9] hover:text-[#161c26]"
          aria-label={shown ? 'Hide password' : 'Show password'}
          aria-pressed={shown}
        >
          {shown ? <EyeOff /> : <Eye />}
        </button>
      </div>
      {below}
      <FieldMessage id={id} error={error} hint={hint} />
    </div>
  );
});

const Eye = () => (
  <svg
    width="20"
    height="20"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);
const EyeOff = () => (
  <svg
    width="20"
    height="20"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M3 3l18 18" />
    <path d="M10.6 5.1A10.6 10.6 0 0 1 12 5c6.4 0 10 7 10 7a17.6 17.6 0 0 1-3.2 4.1M6.6 6.6C3.9 8.4 2 12 2 12s3.6 7 10 7a9.7 9.7 0 0 0 5.4-1.6" />
    <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
  </svg>
);

/** The main button: cobalt, full width, with a shine on hover and a spinner while busy. After a
 *  few seconds it says why it takes long: the server can be waking up. */
export function SubmitButton({ busy, children, busyText = 'Please wait…' }) {
  const slow = useSlow(busy);
  return (
    <div>
      <button
        type="submit"
        disabled={busy}
        className="auth-btn flex h-[52px] w-full items-center justify-center gap-2 rounded-full text-[15px] font-semibold text-white"
      >
        {busy && (
          <span
            className="h-4 w-4 rounded-full border-2 border-white/40 border-t-white"
            style={{ animation: 'auth-spin 0.8s linear infinite' }}
            aria-hidden="true"
          />
        )}
        {busy ? busyText : children}
      </button>
      <p role="status" className={slow ? 'mt-3 text-center text-[14px] text-[#5c667a]' : 'sr-only'}>
        {slow && 'Splitzy is waking up. This can take up to a minute.'}
      </p>
    </div>
  );
}

/** A message for the whole form, read out by screen readers when it appears. */
export function FormAlert({ children }) {
  if (!children) return null;
  return (
    <div
      role="alert"
      className="flex items-start gap-2.5 rounded-2xl border border-[#fecaca] bg-[#fef2f2] px-4 py-3 text-[14px] font-medium text-[#b91c1c]"
    >
      <span aria-hidden="true" className="mt-px">
        !
      </span>
      <span>{children}</span>
    </div>
  );
}
