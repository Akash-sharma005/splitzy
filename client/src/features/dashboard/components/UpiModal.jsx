import { useState } from 'react';
import { Button } from '../../../components/ui/Button.jsx';
import { Input } from '../../../components/ui/Input.jsx';
import { Modal } from '../../../components/ui/Modal.jsx';
import { authErrorMessage, fieldErrors } from '../../auth/lib/errors.js';
import { useUpdateProfile } from '../../settings/hooks.js';

/** Save your UPI ID without leaving the dashboard. The server checks the format. */
export function UpiModal({ open, onClose, onSaved }) {
  return (
    <Modal open={open} onClose={onClose} title="How should friends pay you?">
      <UpiForm onSaved={onSaved} />
    </Modal>
  );
}

function UpiForm({ onSaved }) {
  const [upiId, setUpiId] = useState('');
  const save = useUpdateProfile();
  const [empty, setEmpty] = useState(false);
  const error = empty
    ? 'Enter your UPI ID'
    : save.error && (fieldErrors(save.error).upiId || authErrorMessage(save.error));

  const submit = (e) => {
    e.preventDefault();
    const value = upiId.trim();
    setEmpty(!value);
    if (value) save.mutate({ upiId: value }, { onSuccess: onSaved });
  };

  return (
    <form onSubmit={submit} noValidate>
      <Input
        label="UPI ID"
        placeholder="name@okaxis"
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        autoFocus
        value={upiId}
        error={error}
        onChange={(e) => {
          setUpiId(e.target.value);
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
