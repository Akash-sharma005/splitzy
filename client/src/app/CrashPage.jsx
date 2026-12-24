import { useEffect } from 'react';
import { useRouteError } from 'react-router-dom';
import { Button } from '../components/ui/Button.jsx';
import '../styles/app.css';

/** Instead of a page that broke, or one whose files couldn't be downloaded. */
export default function CrashPage() {
  const error = useRouteError();
  useEffect(() => console.error(error), [error]);
  return (
    <main className="app-root gr-problem gr-problem-page">
      <title>Something went wrong · Splitzy</title>
      <h1>Something went wrong</h1>
      <p role="alert">Check your internet, then load the page again.</p>
      <Button onClick={() => window.location.reload()}>Load again</Button>
    </main>
  );
}
