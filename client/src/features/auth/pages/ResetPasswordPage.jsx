import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, useParams } from 'react-router-dom';
import { FormAlert, PasswordField, SubmitButton } from '../components/Fields.jsx';
import FormArt from '../components/FormArt.jsx';
import StatusIcon from '../components/StatusIcon.jsx';
import StrengthMeter from '../components/StrengthMeter.jsx';
import { useResetPassword } from '../hooks.js';
import { authErrorMessage, fieldErrors } from '../lib/errors.js';
import { BackToLogin } from './ForgotPasswordPage.jsx';

const schema = z
  .object({
    newPassword: z
      .string()
      .min(8, 'Use at least 8 characters')
      .max(128, 'Keep it under 128 characters'),
    confirm: z.string().min(1, 'Type the password again'),
  })
  .refine((v) => v.newPassword === v.confirm, {
    path: ['confirm'],
    message: "The passwords don't match",
  });

export default function ResetPasswordPage() {
  const { token } = useParams();
  const reset = useResetPassword();
  const {
    register,
    handleSubmit,
    setError,
    watch,
    formState: { errors },
  } = useForm({ resolver: zodResolver(schema), defaultValues: { newPassword: '', confirm: '' } });

  if (reset.isSuccess) return <PasswordUpdated />;
  if (reset.error?.code === 'RESET_TOKEN_INVALID') return <LinkExpired />;

  const onSubmit = ({ newPassword }) =>
    reset.mutate(
      { token, newPassword },
      {
        onError: (err) =>
          Object.entries(fieldErrors(err)).forEach(([field, message]) =>
            setError(field === 'newPassword' ? 'newPassword' : 'root', { message }),
          ),
      },
    );

  const formError =
    reset.error && !Object.keys(fieldErrors(reset.error)).length
      ? authErrorMessage(reset.error)
      : null;

  return (
    <>
      <BackToLogin />
      <FormArt name="reset" className="mt-5" />
      <h2 className="font-display mt-1 text-[38px] leading-[1.08] font-semibold tracking-[-0.02em]">
        Set a new password
      </h2>
      <p className="mt-2 mb-7 text-[15px] text-[#5c667a]">
        Choose a password you don't use anywhere else. You'll be logged out on all other devices.
      </p>
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-5">
        <FormAlert>{formError}</FormAlert>
        <PasswordField
          label="New password"
          autoComplete="new-password"
          placeholder="At least 8 characters"
          error={errors.newPassword?.message}
          below={<StrengthMeter password={watch('newPassword')} />}
          {...register('newPassword')}
        />
        <PasswordField
          label="Confirm new password"
          autoComplete="new-password"
          placeholder="Type it again"
          error={errors.confirm?.message}
          {...register('confirm')}
        />
        <SubmitButton busy={reset.isPending} busyText="Saving…">
          Update password
        </SubmitButton>
      </form>
    </>
  );
}

function PasswordUpdated() {
  return (
    <div className="text-center" aria-live="polite">
      <StatusIcon name="check" tone="mint" className="mx-auto" />
      <h2 className="font-display mt-5 text-[36px] leading-[1.08] font-semibold tracking-[-0.02em]">
        Password updated
      </h2>
      <p className="mx-auto mt-3 max-w-[22rem] text-[15px] text-[#5c667a]">
        You're all set. For safety, we logged you out on every other device.
      </p>
      <Link
        to="/login"
        className="auth-btn mt-7 flex h-[52px] w-full items-center justify-center rounded-full text-[15px] font-semibold text-white"
      >
        Log in with your new password
      </Link>
    </div>
  );
}

function LinkExpired() {
  return (
    <div className="text-center" aria-live="polite">
      <StatusIcon name="broken" tone="amber" className="mx-auto" />
      <h2 className="font-display mt-5 text-[36px] leading-[1.08] font-semibold tracking-[-0.02em]">
        This link has expired
      </h2>
      <p className="mx-auto mt-3 max-w-[22rem] text-[15px] text-[#5c667a]">
        Reset links work for 30 minutes and only once. Ask for a new one and use the latest email.
      </p>
      <Link
        to="/forgot-password"
        className="auth-btn mt-7 flex h-[52px] w-full items-center justify-center rounded-full text-[15px] font-semibold text-white"
      >
        Send a new link
      </Link>
      <Link
        to="/login"
        className="mt-4 inline-block text-[14px] font-semibold text-[#2557d6] hover:underline"
      >
        Back to log in
      </Link>
    </div>
  );
}
