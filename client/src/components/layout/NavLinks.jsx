import { Link, useLocation } from 'react-router-dom';
import { Icon } from '../ui/Icon.jsx';
import { NAV, activeNav } from './nav.js';

/** The main links. A coloured pill slides to the page you are on (side menu and phone bar). */
export function NavLinks({ className }) {
  const active = activeNav(useLocation().pathname);
  return (
    <nav className={className} aria-label="Main">
      <span className="sh-pill" style={{ '--i': active }} hidden={active < 0} />
      {NAV.map((n, i) => (
        <Link
          key={n.to}
          to={n.to}
          className={i === active ? 'on' : undefined}
          aria-current={i === active ? 'page' : undefined}
        >
          <Icon name={n.icon} />
          {n.label}
        </Link>
      ))}
    </nav>
  );
}
