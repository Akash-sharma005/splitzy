import { Link } from 'react-router-dom';
import SplitzyLogo from '../../features/landing/components/SplitzyLogo.jsx';
import { NotificationBell } from '../../features/notifications/components/NotificationBell.jsx';
import { Button } from '../ui/Button.jsx';
import { Icon } from '../ui/Icon.jsx';
import { ProfileMenu } from './ProfileMenu.jsx';

const today = () =>
  new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' });

// Search joins this bar later.
export function Topbar() {
  return (
    <header className="sh-top">
      <Link to="/app" className="sh-top-logo" aria-label="Splitzy dashboard">
        <SplitzyLogo size={30} />
      </Link>
      <span className="sh-date">{today()}</span>
      <NotificationBell />
      <Button className="sh-add" to="?add" aria-label="Add expense">
        <Icon name="plus" size={20} />
        <span>Add expense</span>
      </Button>
      <div className="sh-top-me">
        <ProfileMenu />
      </div>
    </header>
  );
}
