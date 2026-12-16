import { Link } from 'react-router-dom';
import { useAuth } from '../../features/auth/AuthContext.jsx';
import { useLogout } from '../../features/auth/hooks.js';
import { NotificationBell } from '../../features/notifications/components/NotificationBell.jsx';
import { Button } from '../ui/Button.jsx';

export function Topbar() {
  const { user } = useAuth();
  const logout = useLogout();
  return (
    <header className="topbar">
      <span>Hi, {user?.name}</span>
      <div className="topbar-actions">
        <Link to="/notifications">
          <NotificationBell />
        </Link>
        <Button variant="ghost" onClick={() => logout.mutate()} loading={logout.isPending}>
          Log out
        </Button>
      </div>
    </header>
  );
}
