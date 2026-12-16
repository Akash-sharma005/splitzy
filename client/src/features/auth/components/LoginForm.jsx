import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '../../../components/ui/Button.jsx';
import { Input } from '../../../components/ui/Input.jsx';
import { useLogin } from '../hooks.js';

export function LoginForm() {
  const [form, setForm] = useState({ email: '', password: '' });
  const login = useLogin();
  const navigate = useNavigate();
  const [params] = useSearchParams();

  const onSubmit = (e) => {
    e.preventDefault();
    login.mutate(form, {
      onSuccess: () => navigate(params.get('next') || '/dashboard', { replace: true }),
    });
  };
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  return (
    <form onSubmit={onSubmit} className="stack">
      <Input
        label="Email"
        type="email"
        autoComplete="email"
        value={form.email}
        onChange={set('email')}
        required
      />
      <Input
        label="Password"
        type="password"
        autoComplete="current-password"
        value={form.password}
        onChange={set('password')}
        required
      />
      {login.error && <p className="form-error">{login.error.message}</p>}
      <Button type="submit" loading={login.isPending}>
        Log in
      </Button>
    </form>
  );
}
