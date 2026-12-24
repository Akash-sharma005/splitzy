import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useLogin, useOpenSignup } from '../hooks.js';
import { useAuthFx } from '../lib/authFx.js';
import { authErrorMessage, fieldErrors } from '../lib/errors.js';
import { safeRedirect } from '../lib/redirect.js';
import { FormAlert, PasswordField, SubmitButton, TextField } from './Fields.jsx';

const schema = z.object({
  email: z.string().trim().min(1, 'Enter your email').email('Enter a valid email'),
  password: z.string().min(1, 'Enter your password'),
});

export function LoginForm() {
  const fx = useAuthFx();
  const login = useLogin({ beforeEnter: () => fx.celebrate('login') });
  const openSignup = useOpenSignup();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({ resolver: zodResolver(schema), defaultValues: { email: '', password: '' } });

  const onSubmit = (values) =>
    login.mutate(values, {
      onSuccess: () => navigate(safeRedirect(params.get('redirect')), { replace: true }),
      onError: async (err) => {
        if (err.code === 'EMAIL_NOT_VERIFIED') {
          await openSignup();
          navigate({ pathname: '/signup', search: params.toString() }, { replace: true });
          return;
        }
        if (err.code === 'INVALID_CREDENTIALS') fx.shake();
        Object.entries(fieldErrors(err)).forEach(([field, message]) =>
          setError(field, { message }),
        );
      },
    });

  const formError =
    login.error && !Object.keys(fieldErrors(login.error)).length
      ? authErrorMessage(login.error)
      : null;

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-5">
      <FormAlert>{formError}</FormAlert>
      <TextField
        label="Email"
        type="email"
        autoComplete="email"
        inputMode="email"
        placeholder="you@email.com"
        error={errors.email?.message}
        {...register('email')}
      />
      <PasswordField
        label="Password"
        autoComplete="current-password"
        placeholder="Your password"
        error={errors.password?.message}
        aside={
          <Link
            to="/forgot-password"
            className="text-[13px] font-semibold text-[#2557d6] hover:underline"
          >
            Forgot password?
          </Link>
        }
        {...register('password')}
      />
      <SubmitButton busy={login.isPending} busyText="Logging in…">
        Log in to Splitzy
      </SubmitButton>
    </form>
  );
}
