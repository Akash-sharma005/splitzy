import { Suspense, lazy, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import SplitzyLogo, { SplitzyMark } from '../../landing/components/SplitzyLogo.jsx';
import ThreeBoundary from '../../landing/components/ThreeBoundary.jsx';
import { canUse3D } from '../../landing/lib/webgl.js';

// three.js is only downloaded when the 3D scene is actually shown.
const AuthScene = lazy(() => import('../three/AuthScene.jsx'));

const HEADLINE = ['Split', 'bills,'];
const ACCENT = ['not', 'friendships.'];

const TOASTS = [
  { icon: '✓', tone: 'bg-[#0f766e]', title: 'Priya paid ₹1,200', sub: 'UPI · Confirmed just now' },
  { icon: '!', tone: 'bg-[#b45309]', title: 'Goa budget at 80%', sub: '₹4,800 left for the trip' },
  {
    icon: '$',
    tone: 'bg-[#2557d6]',
    title: 'USD 42 → ₹3,528',
    sub: "Today's rate, saved in paise",
  },
];

/** Left side of the auth pages: night sky, the 3D split coin, headline and live toasts. */
export default function BrandPanel({ mode }) {
  const [use3D] = useState(canUse3D);
  const [ready, setReady] = useState(false);

  return (
    <aside className="auth-sky relative hidden min-h-svh overflow-hidden text-white min-[860px]:flex min-[860px]:w-[52%] min-[860px]:flex-col">
      <div className="auth-aurora" aria-hidden="true" />
      <div className="auth-grain" aria-hidden="true" />

      {use3D ? (
        <ThreeBoundary>
          <Suspense fallback={null}>
            <div
              className="absolute inset-0 transition-opacity duration-1000"
              style={{ opacity: ready ? 1 : 0 }}
            >
              <AuthScene mode={mode} onReady={() => setReady(true)} />
            </div>
          </Suspense>
        </ThreeBoundary>
      ) : (
        <FlatCoin />
      )}

      <div className="pointer-events-none relative z-10 flex flex-1 flex-col p-10 xl:p-14">
        <Link to="/" className="pointer-events-auto self-start" aria-label="Splitzy home">
          <SplitzyLogo tone="dark" size={34} />
        </Link>

        <div className="mt-14 max-w-[30rem] xl:mt-20">
          <p className="auth-word mb-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[13px] font-semibold text-[#cfe0ff]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#5eead4]" />
            Bill splitting for India
          </p>
          <h1 className="font-display text-[clamp(2.75rem,4.6vw,4.4rem)] leading-[1.02] font-semibold tracking-[-0.02em]">
            {HEADLINE.map((w, i) => (
              <span
                key={w}
                className="auth-word mr-[0.22em]"
                style={{ animationDelay: `${0.15 + i * 0.09}s` }}
              >
                {w}
              </span>
            ))}
            <br />
            {ACCENT.map((w, i) => (
              <span
                key={w}
                className="auth-word auth-accent mr-[0.22em] italic"
                style={{ animationDelay: `${0.33 + i * 0.09}s` }}
              >
                {w}
              </span>
            ))}
          </h1>
          <p
            className="auth-word mt-5 max-w-[26rem] text-[17px] leading-relaxed text-[#b8c2d4]"
            style={{ animationDelay: '0.6s' }}
          >
            Shared expenses for flatmates, trips and friends. Settle up by UPI, down to the exact
            paisa.
          </p>
        </div>

        <div className="mt-auto flex items-end justify-between gap-6">
          <ToastStack />
          <p className="hidden text-[13px] text-[#8a96ad] xl:block">
            Integer-paise maths · No payment gateway fees
          </p>
        </div>
      </div>
    </aside>
  );
}

/** Three glass notifications that take turns at the bottom of the panel. */
function ToastStack() {
  const [i, setI] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setI((n) => (n + 1) % TOASTS.length), 3400);
    return () => clearInterval(id);
  }, []);
  const order = [i, (i + 1) % TOASTS.length];
  return (
    <ul className="grid w-[290px] gap-2.5" aria-hidden="true">
      {order.map((n, k) => {
        const t = TOASTS[n];
        return (
          <li
            key={`${n}-${i}`}
            className={`auth-glass auth-toast-enter flex items-center gap-3 rounded-2xl px-3.5 py-3 ${
              k ? 'scale-[0.96] opacity-55' : ''
            }`}
            style={{ animationDelay: k ? '0.12s' : '0s' }}
          >
            <span
              className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl text-[15px] font-bold ${t.tone}`}
            >
              {t.icon}
            </span>
            <span className="min-w-0">
              <span className="block truncate text-[14px] font-semibold">{t.title}</span>
              <span className="block truncate text-[12px] text-[#b8c2d4]">{t.sub}</span>
            </span>
          </li>
        );
      })}
    </ul>
  );
}

/** Shown when 3D is off (reduced motion, data saver, no WebGL): the logo coin, glowing. */
function FlatCoin() {
  return (
    <div
      className="pointer-events-none absolute inset-0 grid place-items-center"
      aria-hidden="true"
    >
      <div className="relative translate-x-[12%] translate-y-[8%]">
        <div className="absolute inset-[-40%] rounded-full bg-[#3d6dff]/30 blur-3xl" />
        <SplitzyMark size={240} className="relative drop-shadow-[0_30px_40px_rgba(0,0,0,0.45)]" />
      </div>
    </div>
  );
}

/** Phones and narrow windows: a short header instead of the full panel (no 3D). */
export function BrandHeader() {
  return (
    <header className="auth-sky relative overflow-hidden px-6 pt-6 pb-8 text-white min-[860px]:hidden">
      <div className="auth-aurora" aria-hidden="true" />
      <div className="relative">
        <Link to="/" aria-label="Splitzy home" className="inline-block">
          <SplitzyLogo tone="dark" size={28} />
        </Link>
        <p className="font-display mt-6 text-[34px] leading-[1.05] font-semibold tracking-[-0.02em]">
          Split bills, <span className="auth-accent italic">not friendships.</span>
        </p>
      </div>
      <SplitzyMark
        size={120}
        className="absolute -right-6 -bottom-8 opacity-90 drop-shadow-[0_20px_30px_rgba(0,0,0,0.45)]"
      />
    </header>
  );
}
