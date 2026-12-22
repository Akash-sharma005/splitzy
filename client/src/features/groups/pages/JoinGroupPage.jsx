import { Button } from '../../../components/ui/Button.jsx';
import { Placeholder } from '../../../components/ui/Placeholder.jsx';
import '../../../styles/app.css';

/** Opened from an invite link. Public: people may not have an account yet. */
export default function JoinGroupPage() {
  return (
    <main className="app-root sh-alone">
      <Placeholder title="Join a group" icon="link" line="Joining with a link is on its way.">
        <Button to="/app">Go to Splitzy</Button>
      </Placeholder>
    </main>
  );
}
