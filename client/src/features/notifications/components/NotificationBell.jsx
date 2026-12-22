import { Link } from 'react-router-dom';
import { Icon } from '../../../components/ui/Icon.jsx';
import { useNotifications } from '../hooks.js';

export function NotificationBell() {
  const { data } = useNotifications();
  const unread = data?.unreadCount ?? 0;
  return (
    <Link
      to="/app/notifications"
      className="sh-bell"
      aria-label={unread ? `Notifications, ${unread} unread` : 'Notifications'}
    >
      <Icon name="bell" />
      {unread > 0 && <b>{unread > 9 ? '9+' : unread}</b>}
    </Link>
  );
}
