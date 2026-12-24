import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from '../../../components/ui/Icon.jsx';
import { Placeholder } from '../../../components/ui/Placeholder.jsx';
import { useMarkAllRead, useNotifications } from '../hooks.js';
import { timeAgo } from '../lib.js';

const ICONS = {
  member_joined: 'groups',
  member_left: 'groups',
  member_removed: 'groups',
  member_role_changed: 'groups',
  group_archived: 'archive',
  group_unarchived: 'archive',
  group_deleted: 'bin',
  expense_added: 'receipt',
  expense_edited: 'receipt',
  expense_deleted: 'receipt',
  settlement_requested: 'rupee',
  settlement_confirmed: 'check',
  settlement_rejected: 'rupee',
  reminder: 'mail',
  budget_alert: 'insights',
};

/** The latest news, newest first. Opening the page marks everything as read. */
export default function NotificationsPage() {
  const { data } = useNotifications();
  const { mutate: markAllRead, isIdle } = useMarkAllRead();
  const unread = data?.unreadCount ?? 0;

  useEffect(() => {
    if (unread > 0 && isIdle) markAllRead();
  }, [unread, isIdle, markAllRead]);

  if (!data?.items.length) {
    return (
      <Placeholder
        title="Notifications"
        icon="bell"
        line="Group news will show up here."
        soon={false}
      />
    );
  }
  return (
    <>
      <title>Notifications · Splitzy</title>
      <div className="gr-head">
        <h1>Notifications</h1>
      </div>
      <ul className="ui-card nt-list">
        {data.items.map((n) => (
          <li key={n._id}>
            <Link to={n.link || '/app'}>
              <i>
                <Icon name={ICONS[n.type] ?? 'bell'} size={20} />
              </i>
              <span>{n.message}</span>
              <small>{timeAgo(n.createdAt)}</small>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
