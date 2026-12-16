import { Link } from 'react-router-dom';
import { Card } from '../../../components/ui/Card.jsx';
import { SignupForm } from '../components/SignupForm.jsx';

export default function SignupPage() {
  return (
    <div className="auth-page">
      <Card title="Create your account">
        <SignupForm />
        <p className="muted">
          Already have an account? <Link to="/login">Log in</Link>
        </p>
      </Card>
    </div>
  );
}
