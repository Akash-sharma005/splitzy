import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../../../components/ui/Button.jsx';
import { Input } from '../../../components/ui/Input.jsx';
import { Modal } from '../../../components/ui/Modal.jsx';
import { inviteTokenFrom } from '../../auth/lib/invite.js';

/** Paste a friend's invite link to open it. */
export function JoinModal({ open, onClose }) {
  return (
    <Modal open={open} onClose={onClose} title="Join your friends">
      <JoinForm />
    </Modal>
  );
}

function JoinForm() {
  const navigate = useNavigate();
  const [link, setLink] = useState('');
  const [error, setError] = useState('');

  const submit = (e) => {
    e.preventDefault();
    const token = inviteTokenFrom(link);
    if (token) navigate(`/invite/${encodeURIComponent(token)}`);
    else setError('Paste the invite link your friend sent you');
  };

  return (
    <form onSubmit={submit} noValidate>
      <Input
        label="Invite link"
        placeholder="Paste it here"
        autoComplete="off"
        autoFocus
        value={link}
        error={error}
        onChange={(e) => {
          setLink(e.target.value);
          setError('');
        }}
      />
      <Button type="submit">Open invite</Button>
    </form>
  );
}
