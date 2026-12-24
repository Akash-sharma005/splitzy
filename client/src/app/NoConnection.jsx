import { useEffect } from 'react';
import { Button } from '../components/ui/Button.jsx';
import { authErrorMessage } from '../features/auth/lib/errors.js';
import '../styles/app.css';

/** Splitzy didn't answer, so we can't tell who this is. They are not logged out. */
export default function NoConnection({ error, retry }) {
  useEffect(() => {
    const again = () => retry();
    window.addEventListener('online', again);
    return () => window.removeEventListener('online', again);
  }, [retry]);
  return (
    <main className="app-root gr-problem gr-problem-page">
      <title>No connection · Splitzy</title>
      <h1>Can’t reach Splitzy</h1>
      <p role="alert">{authErrorMessage(error)}</p>
      <Button onClick={() => retry()}>Try again</Button>
    </main>
  );
}
