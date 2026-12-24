import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../features/auth/AuthContext.jsx';
import { useLogout } from '../../features/auth/hooks.js';
import { authErrorMessage } from '../../features/auth/lib/errors.js';
import { Avatar } from '../ui/Avatar.jsx';
import { Icon } from '../ui/Icon.jsx';

/**
 * Your photo, which opens Profile & settings and Log out. `full` also shows the name
 * (side menu); without it only the photo shows (phone top bar).
 */
export function ProfileMenu({ full = false }) {
  const { user } = useAuth();
  const logout = useLogout();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const box = useRef(null);
  const button = useRef(null);

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => !box.current?.contains(e.target) && setOpen(false);
    const onKey = (e) => {
      if (e.key !== 'Escape') return;
      setOpen(false);
      button.current?.focus();
    };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div ref={box} className={`sh-me ${full ? 'full' : ''}`}>
      <button
        ref={button}
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label={full ? undefined : 'Your profile'}
      >
        <Avatar name={user?.name} src={user?.avatarUrl} size={full ? 42 : 40} />
        {full && (
          <span>
            <b>{user?.name}</b>
            <small>Profile &amp; settings</small>
          </span>
        )}
      </button>
      {open && (
        <div className="sh-menu">
          <Link to="/app/profile" onClick={() => setOpen(false)}>
            <Icon name="settings" size={20} />
            Profile &amp; settings
          </Link>
          <button type="button" onClick={() => logout.mutate()} disabled={logout.isPending}>
            <Icon name="logout" size={20} />
            {logout.isPending ? 'Logging out…' : 'Log out'}
          </button>
          {logout.error && (
            <p className="gr-error" role="alert">
              {authErrorMessage(logout.error)}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
