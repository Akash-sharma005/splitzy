import { useId, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useCancelSignup, useResendCode, useVerifySignup } from '../hooks.js';
import { useAuthFx } from '../lib/authFx.js';
import { authErrorMessage, fieldErrors } from '../lib/errors.js';
import { safeRedirect } from '../lib/redirect.js';
import { FormAlert, SubmitButton } from './Fields.jsx';
import ResendButton from './ResendButton.jsx';
import StatusIcon from './StatusIcon.jsx';

const NOT_SENT = 'We couldn’t send the email. Check the address, or resend the code.';

/**
 * Step 2 of signing up: the 6 numbers from the email. `emailSent` is missing when this page was
 * opened again later: then nothing was sent just now, so there is no wait before "Resend".
 */
export default function SignupCode({ email, emailSent }) {
  const fx = useAuthFx();
  const verify = useVerifySignup({ beforeEnter: () => fx.celebrate('signup') });
  const resend = useResendCode();
  const cancel = useCancelSignup();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [code, setCode] = useState('');
  const id = useId();

  const send = (value) => {
    if (verify.isPending || value.length !== 6) return;
    resend.reset();
    verify.mutate(value, {
      onSuccess: () => navigate(safeRedirect(params.get('redirect')), { replace: true }),
      onError: (err) => {
        if (err.code === 'NETWORK_ERROR') return; // keep the code, to try again
        fx.shake();
        setCode('');
      },
    });
  };
  const type = (text) => {
    const numbers = text.replace(/\D/g, '').slice(0, 6);
    setCode(numbers);
    if (numbers.length === 6 && numbers !== code) send(numbers);
  };
  const sendAgain = () => {
    verify.reset();
    resend.mutate();
  };

  const sent = resend.data?.emailSent ?? emailSent;
  const error = verify.error ?? resend.error;
  const message = error
    ? (fieldErrors(error).code ?? authErrorMessage(error))
    : sent === false && !resend.isPending
      ? NOT_SENT
      : null;

  return (
    <div className="text-center">
      <StatusIcon name="mail" tone="mint" className="mx-auto" />
      <h2 className="font-display mt-5 text-[36px] leading-[1.08] font-semibold tracking-[-0.02em]">
        Check your email
      </h2>
      <p className="mx-auto mt-3 max-w-[22rem] text-[15px] text-[#5c667a]">
        Type the 6-digit code we sent to{' '}
        <b className="font-semibold break-words text-[#161c26]">{email}</b>. Check your spam folder
        too.
      </p>
      <form
        className="mt-7 grid gap-5"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          send(code);
        }}
      >
        {message && (
          <div className="text-left">
            <FormAlert>{message}</FormAlert>
          </div>
        )}
        <div>
          <label htmlFor={id} className="sr-only">
            6-digit code
          </label>
          <input
            id={id}
            className="auth-input auth-code"
            inputMode="numeric"
            autoComplete="one-time-code"
            autoFocus
            placeholder="••••••"
            value={code}
            readOnly={verify.isPending}
            onChange={(e) => type(e.target.value)}
          />
        </div>
        <SubmitButton busy={verify.isPending} busyText="Checking…">
          Confirm email
        </SubmitButton>
      </form>
      <ResendButton
        label="Resend code"
        busy={resend.isPending}
        waitFirst={emailSent === true}
        onResend={sendAgain}
        className="mt-3"
      />
      <p className="sr-only" role="status">
        {resend.data?.emailSent ? 'Code sent again.' : ''}
      </p>
      <button
        type="button"
        disabled={cancel.isPending}
        onClick={() => cancel.mutate()}
        className="mt-5 text-[14px] font-semibold text-[#2557d6] hover:underline"
      >
        Use a different email
      </button>
    </div>
  );
}
