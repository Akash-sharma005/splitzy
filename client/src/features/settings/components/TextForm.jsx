import { useState } from 'react';
import { Button } from '../../../components/ui/Button.jsx';
import { Input } from '../../../components/ui/Input.jsx';
import { authErrorMessage, fieldErrors } from '../../auth/lib/errors.js';
import { useUpdateProfile } from '../hooks.js';

/** Change one text of your profile: your name or your UPI ID. */
export function TextForm({ field, value, emptyError, onDone, onType, ...input }) {
  const [text, setText] = useState(value ?? '');
  const [empty, setEmpty] = useState(false);
  const save = useUpdateProfile();
  const error = empty
    ? emptyError
    : save.error && (fieldErrors(save.error)[field] || authErrorMessage(save.error));

  const submit = (e) => {
    e.preventDefault();
    const next = text.trim();
    setEmpty(!next);
    if (next) save.mutate({ [field]: next }, { onSuccess: onDone });
  };
  return (
    <form className="gr-side" onSubmit={submit} noValidate>
      <Input
        {...input}
        autoFocus
        value={text}
        error={error}
        onChange={(e) => {
          setText(e.target.value);
          onType?.(e.target.value.trim());
          setEmpty(false);
          if (save.error) save.reset();
        }}
      />
      <Button type="submit" loading={save.isPending}>
        Save
      </Button>
    </form>
  );
}
