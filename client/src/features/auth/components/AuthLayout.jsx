import { useCallback, useMemo, useRef, useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { useHideDevtools } from '../../../app/devtoolsVisibility.js';
import { AuthFxContext, prefersReducedMotion } from '../lib/authFx.js';
import BrandPanel, { BrandHeader } from './BrandPanel.jsx';
import Confetti from './Confetti.jsx';
import '../auth.css';

const MODES = { '/login': 'login', '/signup': 'signup', '/welcome': 'settle' };

const CHIPS = [
  {
    className: '-right-10 top-10',
    icon: '✓',
    tone: 'bg-[#0f766e]',
    title: 'Rahul paid you ₹450',
    sub: 'UPI · just now',
    delay: '0s',
  },
  {
    className: '-left-8 -bottom-12',
    icon: '₹',
    tone: 'bg-[#2557d6]',
    title: 'Rent split 3 ways',
    sub: '₹8,000 each · settled',
    delay: '-3s',
  },
];

/**
 * Shared frame for the auth pages. The brand panel (with its 3D scene) stays mounted while
 * you switch between Log in and Sign up, so the coin animates instead of reloading.
 */
export default function AuthLayout() {
  useHideDevtools();
  const { pathname } = useLocation();
  const [fx, setFx] = useState(null); // null | 'login' | 'signup' while celebrating
  const mode = fx ? 'snap' : MODES[pathname] || 'other';
  const stage = useRef(null);
  const frame = useRef(0);
  const card = useRef(null);

  // Login: the coin halves click shut. Signup: the same, plus confetti and a 🎉 card.
  const celebrate = useCallback((kind) => {
    if (prefersReducedMotion()) return Promise.resolve();
    setFx(kind);
    return new Promise((done) =>
      setTimeout(
        () => {
          done();
          setFx(null);
        },
        kind === 'signup' ? 1600 : 900,
      ),
    );
  }, []);

  const shake = useCallback(() => {
    const el = card.current;
    if (!el || prefersReducedMotion()) return;
    el.classList.remove('auth-shake');
    void el.offsetWidth; // restart the animation if it is already running
    el.classList.add('auth-shake');
  }, []);

  const fxValue = useMemo(() => ({ celebrate, shake }), [celebrate, shake]);

  // A soft light follows the mouse (one style update per frame, no React re-render).
  const onPointerMove = (e) => {
    const el = stage.current;
    if (!el || frame.current) return;
    const { clientX, clientY } = e;
    frame.current = requestAnimationFrame(() => {
      frame.current = 0;
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', `${clientX - r.left}px`);
      el.style.setProperty('--my', `${clientY - r.top}px`);
    });
  };

  return (
    <AuthFxContext.Provider value={fxValue}>
      <div className="auth-root flex min-h-svh flex-col min-[860px]:flex-row">
        <BrandPanel mode={mode} />
        <BrandHeader />
        <main ref={stage} onPointerMove={onPointerMove} className="auth-stage flex flex-1 flex-col">
          <div className="auth-blob b1" aria-hidden="true" />
          <div className="auth-blob b2" aria-hidden="true" />
          <div className="auth-blob b3" aria-hidden="true" />
          <div className="auth-dots" aria-hidden="true" />
          <div className="auth-spot" aria-hidden="true" />
          <div className="relative z-10 hidden justify-end p-6 min-[860px]:flex">
            <Link
              to={mode === 'settle' ? '/dashboard' : '/'}
              className="rounded-full bg-white/60 px-3 py-1.5 text-[14px] font-semibold text-[#5c667a] backdrop-blur hover:bg-white hover:text-[#161c26]"
            >
              {mode === 'settle' ? 'Skip to dashboard →' : '← Back to home'}
            </Link>
          </div>
          <div className="relative z-10 flex flex-1 items-center justify-center px-4 pt-6 pb-12 min-[860px]:px-6 min-[860px]:pt-0">
            <div className="relative w-full max-w-[488px]">
              <div
                ref={card}
                key={pathname}
                className="auth-card-enter auth-card"
                onAnimationEnd={(e) =>
                  e.animationName === 'auth-shake' && e.currentTarget.classList.remove('auth-shake')
                }
              >
                <Outlet />
                {fx === 'signup' && (
                  <div className="auth-party" role="status">
                    <span className="auth-party-emoji" aria-hidden="true">
                      🎉
                    </span>
                    <b>Account created!</b>
                    <span>Welcome to Splitzy</span>
                  </div>
                )}
              </div>
              {CHIPS.map((c) => (
                <div
                  key={c.title}
                  className={`auth-chip ${c.className}`}
                  style={{ animationDelay: c.delay }}
                  aria-hidden="true"
                >
                  <i className={c.tone}>{c.icon}</i>
                  <span>
                    <b>{c.title}</b>
                    <small>{c.sub}</small>
                  </span>
                </div>
              ))}
            </div>
          </div>
        </main>
        {fx === 'signup' && <Confetti fire origin={() => cardOrigin(card.current)} />}
      </div>
    </AuthFxContext.Provider>
  );
}

/** Confetti bursts from the top part of the card. */
function cardOrigin(el) {
  const r = el?.getBoundingClientRect();
  return r ? { x: r.left + r.width / 2, y: r.top + r.height * 0.35 } : null;
}
