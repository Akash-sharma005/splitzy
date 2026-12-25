import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useSignup } from '../hooks.js';
import { authErrorMessage, fieldErrors } from '../lib/errors.js';
import { FormAlert, PasswordField, SubmitButton, TextField } from './Fields.jsx';
import StrengthMeter from './StrengthMeter.jsx';

// Same UPI rule as the server (PATCH /users/me).
const UPI = /^[\w.-]{2,256}@[a-zA-Z][a-zA-Z]{2,64}$/;

const schema = z.object({
  name: z.string().trim().min(1, 'Enter your name').max(80, 'Keep it under 80 characters'),
  email: z.string().trim().min(1, 'Enter your email').email('Enter a valid email'),
  password: z.string().min(8, 'Use at least 8 characters').max(128, 'Keep it under 128 characters'),
  upiId: z
    .string()
    .trim()
    .refine((v) => v === '' || UPI.test(v), 'Enter a valid UPI ID, like name@okaxis'),
});

const EMPTY = { name: '', email: '', password: '', upiId: '' };

/** Step 1 of signing up. `draft` is what was typed before, for "Use a different email". */
export function SignupForm({ draft = EMPTY, onDraft, notice }) {
  const signup = useSignup();
  const {
    register,
    handleSubmit,
    setError,
    getValues,
    watch,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: draft,
  });

  // Also when the code page of an earlier signup takes over while someone is typing.
  useEffect(() => () => onDraft?.(getValues()), [onDraft, getValues]);

  const onSubmit = (values) => {
    onDraft?.(values);
    signup.mutate(values, {
      onError: (err) =>
        Object.entries(fieldErrors(err)).forEach(([field, message]) =>
          setError(field, { message }),
        ),
    });
  };

  const formError =
    signup.error && !Object.keys(fieldErrors(signup.error)).length
      ? authErrorMessage(signup.error)
      : null;

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-[18px]">
      <FormAlert>{formError ?? (signup.isIdle ? notice : null)}</FormAlert>
      <TextField
        label="Full name"
        autoComplete="name"
        placeholder="Akash Sharma"
        error={errors.name?.message}
        {...register('name')}
      />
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
        autoComplete="new-password"
        placeholder="At least 8 characters"
        error={errors.password?.message}
        below={<StrengthMeter password={watch('password')} />}
        {...register('password')}
      />
      <TextField
        label="UPI ID"
        optional
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        placeholder="name@okaxis"
        hint="So friends can pay you in one tap. You can add it later."
        error={errors.upiId?.message}
        {...register('upiId')}
      />
      <SubmitButton busy={signup.isPending} busyText="Sending your code…">
        Create account
      </SubmitButton>
      <p className="text-center text-[12px] leading-relaxed text-[#5c667a]">
        No payment gateway, no fees. Money goes straight from UPI to UPI.
      </p>
    </form>
  );
}
