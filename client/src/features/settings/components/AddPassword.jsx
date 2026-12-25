import { Button } from '../../../components/ui/Button.jsx';
import { useForgotPassword } from '../../auth/hooks.js';
import { authErrorMessage } from '../../auth/lib/errors.js';

/** For people who only log in with Google. The emailed link is the same as "Forgot password?". */
export function AddPassword({ email, onClose }) {
  const send = useForgotPassword();
  if (send.isSuccess) {
    return (
      <div className="gr-side">
        <p>We sent a link to {email}. Open it to choose your password.</p>
        <Button onClick={onClose}>Done</Button>
      </div>
    );
  }
  return (
    <div className="gr-side">
      <p>
        You log in with Google, so you don’t need a password. If you want one too, we email you a
        link to choose it.
      </p>
      {send.error && (
        <p className="gr-error" role="alert">
          {authErrorMessage(send.error)}
        </p>
      )}
      <Button loading={send.isPending} onClick={() => send.mutate({ email })}>
        Email me the link
      </Button>
    </div>
  );
}
