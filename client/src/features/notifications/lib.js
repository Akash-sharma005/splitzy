const MINUTE = 60_000;

/** "Just now", "5 min ago", "3 h ago", "Yesterday" or "12 Dec". */
export function timeAgo(date, now = new Date()) {
  const then = new Date(date);
  const minutes = Math.floor((now - then) / MINUTE);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes} min ago`;
  if (then.toDateString() === now.toDateString()) return `${Math.floor(minutes / 60)} h ago`;
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (then.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return then.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}
