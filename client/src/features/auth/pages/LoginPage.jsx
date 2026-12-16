import { Link } from 'react-router-dom';
import { Card } from '../../../components/ui/Card.jsx';
import { LoginForm } from '../components/LoginForm.jsx';

export default function LoginPage() {
  return (
    <div className="auth-page">
      <Card title="Log in to Splitzy">
        <LoginForm />
        <p className="muted">
          New here? <Link to="/signup">Create an account</Link>
        </p>
      </Card>
    </div>
  );
}
