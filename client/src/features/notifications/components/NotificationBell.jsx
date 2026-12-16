import { useNotifications } from '../hooks.js';

export function NotificationBell() {
  const { data } = useNotifications();
  const unread = data?.unreadCount ?? 0;
  return (
    <span className="bell" aria-label={`${unread} unread notifications`}>
      🔔{unread > 0 && <span className="bell-count">{unread}</span>}
    </span>
  );
}
