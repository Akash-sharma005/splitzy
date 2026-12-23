import { useState } from 'react';
import { Button } from '../../../components/ui/Button.jsx';
import { Input } from '../../../components/ui/Input.jsx';
import StrengthMeter from '../../auth/components/StrengthMeter.jsx';
import { authErrorMessage } from '../../auth/lib/errors.js';
import { useChangePassword } from '../hooks.js';

export function PasswordForm({ done, onDone, onClose }) {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [show, setShow] = useState(false);
  const [checked, setChecked] = useState(false);
  const save = useChangePassword();
  const wrong = save.error?.code === 'INVALID_PASSWORD';

  if (done) {
    return (
      <div className="gr-side">
        <p>Your other devices are logged out.</p>
        <Button onClick={onClose}>Done</Button>
      </div>
    );
  }
  const submit = (e) => {
    e.preventDefault();
    setChecked(true);
    if (!current || next.length < 8) return;
    save.mutate({ currentPassword: current, newPassword: next }, { onSuccess: onDone });
  };
  const type = show ? 'text' : 'password';
  return (
    <form className="gr-side" onSubmit={submit} noValidate>
      <Input
        label="Current password"
        type={type}
        autoComplete="current-password"
        value={current}
        error={wrong ? 'That’s not your current password' : checked && !current && 'Enter it first'}
        onChange={(e) => {
          setCurrent(e.target.value);
          if (save.error) save.reset();
        }}
      />
      <div>
        <Input
          label="New password"
          type={type}
          autoComplete="new-password"
          value={next}
          error={checked && next.length < 8 && 'Use at least 8 characters'}
          onChange={(e) => setNext(e.target.value)}
        />
        <StrengthMeter password={next} />
      </div>
      <label className="pf-show">
        <input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} />
        Show passwords
      </label>
      {save.error && !wrong && (
        <p className="gr-error" role="alert">
          {authErrorMessage(save.error)}
        </p>
      )}
      <Button type="submit" loading={save.isPending}>
        Change password
      </Button>
    </form>
  );
}
