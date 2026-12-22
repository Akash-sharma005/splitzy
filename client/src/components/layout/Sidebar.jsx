import { Link } from 'react-router-dom';
import SplitzyLogo from '../../features/landing/components/SplitzyLogo.jsx';
import { NavLinks } from './NavLinks.jsx';
import { ProfileMenu } from './ProfileMenu.jsx';

/** Left menu on a computer. Phones use the bottom bar instead. */
export function Sidebar() {
  return (
    <aside className="sh-side">
      <Link to="/app" className="sh-logo" aria-label="Splitzy dashboard">
        <SplitzyLogo />
      </Link>
      <NavLinks className="sh-links" />
      <ProfileMenu full />
    </aside>
  );
}
