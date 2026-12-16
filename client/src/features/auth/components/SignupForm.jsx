import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '../../../components/ui/Button.jsx';
import { Input } from '../../../components/ui/Input.jsx';
import { useSignup } from '../hooks.js';

export function SignupForm() {
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const signup = useSignup();
  const navigate = useNavigate();
  const [params] = useSearchParams();

  const fieldError = (field) => signup.error?.details?.find((d) => d.field === field)?.message;
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const onSubmit = (e) => {
    e.preventDefault();
    signup.mutate(form, {
      onSuccess: () => navigate(params.get('next') || '/dashboard', { replace: true }),
    });
  };

  return (
    <form onSubmit={onSubmit} className="stack">
      <Input
        label="Name"
        value={form.name}
        onChange={set('name')}
        error={fieldError('name')}
        required
      />
      <Input
        label="Email"
        type="email"
        value={form.email}
        onChange={set('email')}
        error={fieldError('email')}
        required
      />
      <Input
        label="Password"
        type="password"
        autoComplete="new-password"
        minLength={8}
        value={form.password}
        onChange={set('password')}
        error={fieldError('password')}
        required
      />
      {signup.error && !signup.error.details && (
        <p className="form-error">{signup.error.message}</p>
      )}
      <Button type="submit" loading={signup.isPending}>
        Create account
      </Button>
    </form>
  );
}
