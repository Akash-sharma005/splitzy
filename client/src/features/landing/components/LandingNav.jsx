import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { NAV_LINKS } from '../data/content.js';
import SplitzyLogo from './SplitzyLogo.jsx';

/**
 * Fixed top bar. See-through at the very top so it never covers the hero, dark glass while
 * over the rest of the hero, light glass after; hides while scrolling down.
 */
export default function LandingNav({ user }) {
  const [dark, setDark] = useState(true);
  const [hidden, setHidden] = useState(false);
  const [atTop, setAtTop] = useState(true);

  useEffect(() => {
    const hero = document.getElementById('fx-hero');
    if (!hero || !('IntersectionObserver' in window)) return undefined;
    const io = new IntersectionObserver(([e]) => setDark(e.isIntersecting), {
      rootMargin: '-72px 0px 0px 0px',
      threshold: 0,
    });
    io.observe(hero);
    return () => io.disconnect();
  }, []);

  // Slide away while scrolling down, come back on any scroll up.
  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      setAtTop(y < 24);
      if (Math.abs(y - last) < 6) return;
      setHidden(y > last && y > 400);
      last = y;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const linkCls = `font-label text-label-lg transition-colors duration-state-change ${
    dark
      ? 'text-dark-on-surface-variant hover:text-pure-white'
      : 'text-light-on-surface-variant hover:text-light-primary'
  }`;

  return (
    <header
      className={`l-nav${dark ? ' is-dark' : ''}${dark && atTop ? ' is-top' : ''}${hidden ? ' is-hidden' : ''}`}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-gutter-sm px-gutter-md sm:gap-gutter-lg sm:px-gutter-lg py-gutter-md">
        <a
          href="#top"
          className="flex shrink-0 items-center rounded-sm"
          aria-label="Splitzy, back to top"
        >
          <SplitzyLogo tone={dark ? 'dark' : 'light'} />
        </a>

        <nav aria-label="Primary navigation" className="hidden items-center gap-gutter-xl md:flex">
          {NAV_LINKS.map((l) => (
            <a key={l.href} href={l.href} className={linkCls}>
              {l.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-gutter-md">
          {!user && (
            <Link to="/login" className={`${linkCls} whitespace-nowrap`}>
              Log in
            </Link>
          )}
          <Link
            to={user ? '/app' : '/signup'}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-light-primary whitespace-nowrap px-gutter-md py-2.5 sm:px-gutter-lg font-label text-label-lg text-light-on-primary shadow-sm transition-transform duration-state-change hover:-translate-y-0.5"
          >
            {user ? 'Open dashboard' : 'Get started'}
          </Link>
        </div>
      </div>
    </header>
  );
}
