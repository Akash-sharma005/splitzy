import { Link } from 'react-router-dom';
import { useAuth } from '../../auth/AuthContext.jsx';

export default function LandingPage() {
  const { user } = useAuth();
  return (
    <div className="landing">
      <h1>Splitzy</h1>
      <p>Split bills with friends. Settle up over UPI.</p>
      {user ? (
        <Link className="btn btn-primary" to="/dashboard">
          Open dashboard
        </Link>
      ) : (
        <div className="row">
          <Link className="btn btn-primary" to="/signup">
            Get started
          </Link>
          <Link className="btn btn-ghost" to="/login">
            Log in
          </Link>
        </div>
      )}
    </div>
  );
}
