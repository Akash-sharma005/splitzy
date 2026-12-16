import { NavLink } from 'react-router-dom';

const LINKS = [
  ['/dashboard', 'Dashboard'],
  ['/groups', 'Groups'],
  ['/activity', 'Activity'],
  ['/insights', 'Insights'],
  ['/settings', 'Settings'],
];

export function Sidebar() {
  return (
    <nav className="sidebar">
      <div className="brand">Splitzy</div>
      {LINKS.map(([to, label]) => (
        <NavLink
          key={to}
          to={to}
          className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}
        >
          {label}
        </NavLink>
      ))}
    </nav>
  );
}
