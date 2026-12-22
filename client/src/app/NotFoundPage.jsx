import { Button } from '../components/ui/Button.jsx';
import { Placeholder } from '../components/ui/Placeholder.jsx';

export default function NotFoundPage() {
  return (
    <Placeholder title="Page not found" line="That page doesn’t exist." soon={false}>
      <Button to="/app">Back to dashboard</Button>
    </Placeholder>
  );
}
