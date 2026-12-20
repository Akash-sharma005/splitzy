import { Link, useLocation } from 'react-router-dom';

/** Log in / Sign up switch with a sliding pill. Keeps ?redirect when switching. */
export default function AuthSwitch({ mode }) {
  const { search } = useLocation();
  const tabs = [
    ['login', 'Log in', '/login'],
    ['signup', 'Sign up', '/signup'],
  ];
  return (
    <nav
      aria-label="Log in or sign up"
      className="relative grid grid-cols-2 rounded-full bg-[#eef1f6] p-1"
    >
      <span
        aria-hidden="true"
        className="absolute top-1 bottom-1 left-1 w-[calc(50%-4px)] rounded-full bg-white shadow-[0_4px_14px_-6px_rgba(22,28,38,0.35)] transition-transform duration-300 ease-[cubic-bezier(0.2,0.8,0.2,1)]"
        style={{ transform: mode === 'signup' ? 'translateX(100%)' : 'none' }}
      />
      {tabs.map(([key, label, to]) => (
        <Link
          key={key}
          to={{ pathname: to, search }}
          replace
          aria-current={mode === key ? 'page' : undefined}
          className={`relative z-10 rounded-full py-2.5 text-center text-[14px] font-semibold transition-colors ${
            mode === key ? 'text-[#161c26]' : 'text-[#5c667a] hover:text-[#161c26]'
          }`}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
