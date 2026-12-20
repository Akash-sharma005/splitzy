import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link } from 'react-router-dom';
import { FormAlert, SubmitButton, TextField } from '../components/Fields.jsx';
import FormArt from '../components/FormArt.jsx';
import StatusIcon from '../components/StatusIcon.jsx';
import { useForgotPassword } from '../hooks.js';
import { authErrorMessage } from '../lib/errors.js';

const RESEND_SECONDS = 30;
const schema = z.object({
  email: z.string().trim().min(1, 'Enter your email').email('Enter a valid email'),
});

export default function ForgotPasswordPage() {
  const forgot = useForgotPassword();
  const [sentTo, setSentTo] = useState(null);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({ resolver: zodResolver(schema), defaultValues: { email: '' } });

  const send = ({ email }) => forgot.mutate({ email }, { onSuccess: () => setSentTo(email) });

  if (sentTo)
    return (
      <CheckEmail email={sentTo} busy={forgot.isPending} onResend={() => send({ email: sentTo })} />
    );

  return (
    <>
      <BackToLogin />
      <FormArt name="forgot" className="mt-5" />
      <h2 className="font-display mt-1 text-[38px] leading-[1.08] font-semibold tracking-[-0.02em]">
        Forgot your password?
      </h2>
      <p className="mt-2 mb-7 text-[15px] text-[#5c667a]">
        Enter the email you signed up with and we'll send you a link to set a new one. The link
        works for 30 minutes.
      </p>
      <form onSubmit={handleSubmit(send)} noValidate className="grid gap-5">
        <FormAlert>{forgot.error && authErrorMessage(forgot.error)}</FormAlert>
        <TextField
          label="Email"
          type="email"
          autoComplete="email"
          inputMode="email"
          placeholder="you@email.com"
          error={errors.email?.message}
          {...register('email')}
        />
        <SubmitButton busy={forgot.isPending} busyText="Sending…">
          Send reset link
        </SubmitButton>
      </form>
      <p className="mt-6 text-center text-[14px] text-[#5c667a]">
        Remembered it?{' '}
        <Link to="/login" className="font-semibold text-[#2557d6] hover:underline">
          Log in
        </Link>
      </p>
    </>
  );
}

/** Shown after sending: same words whether or not the email has an account. */
function CheckEmail({ email, busy, onResend }) {
  const [left, setLeft] = useState(RESEND_SECONDS);
  useEffect(() => {
    if (left <= 0) return undefined;
    const id = setTimeout(() => setLeft((n) => n - 1), 1000);
    return () => clearTimeout(id);
  }, [left]);

  return (
    <div className="text-center" aria-live="polite">
      <StatusIcon name="mail" tone="mint" className="mx-auto" />
      <h2 className="font-display mt-5 text-[36px] leading-[1.08] font-semibold tracking-[-0.02em]">
        Check your email
      </h2>
      <p className="mx-auto mt-3 max-w-[22rem] text-[15px] text-[#5c667a]">
        If an account exists for <b className="font-semibold text-[#161c26]">{email}</b>, a reset
        link is on its way. It works for 30 minutes. Check your spam folder too.
      </p>
      <button
        type="button"
        disabled={left > 0 || busy}
        onClick={() => {
          onResend();
          setLeft(RESEND_SECONDS);
        }}
        className="mt-7 h-12 w-full rounded-full border border-[#e2e6ee] bg-white text-[15px] font-semibold text-[#161c26] transition-colors enabled:hover:border-[#2557d6] enabled:hover:text-[#2557d6] disabled:cursor-not-allowed disabled:text-[#98a1b3]"
      >
        {left > 0 ? `Resend link in ${left}s` : busy ? 'Sending…' : 'Resend link'}
      </button>
      <Link
        to="/login"
        className="mt-4 inline-block text-[14px] font-semibold text-[#2557d6] hover:underline"
      >
        Back to log in
      </Link>
    </div>
  );
}

export function BackToLogin() {
  return (
    <Link
      to="/login"
      className="-ml-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[14px] font-semibold text-[#5c667a] hover:bg-[#eef1f6] hover:text-[#161c26]"
    >
      ← Back to log in
    </Link>
  );
}
