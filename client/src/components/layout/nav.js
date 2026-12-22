/** The five main pages, in the order of the side menu and the phone bottom bar. */
export const NAV = [
  { to: '/app', icon: 'dashboard', label: 'Dashboard' },
  { to: '/app/groups', icon: 'groups', label: 'Groups' },
  { to: '/app/friends', icon: 'friends', label: 'Friends' },
  { to: '/app/activity', icon: 'activity', label: 'Activity' },
  { to: '/app/insights', icon: 'insights', label: 'Insights' },
];

/** Which menu item a page belongs to (a group's page counts as Groups), or -1 for none. */
export function activeNav(pathname) {
  const path = pathname.replace(/\/+$/, '');
  if (path === '/app') return 0;
  return NAV.findIndex((n, i) => i > 0 && (path === n.to || path.startsWith(`${n.to}/`)));
}
