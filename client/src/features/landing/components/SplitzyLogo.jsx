import { useId } from 'react';

/**
 * The Splitzy "split coin" mark: a coin cut in two, blue and teal halves.
 * Decorative; pair it with the visible name or an aria-label on the link.
 */
export function SplitzyMark({ size = 32, className }) {
  const id = useId();
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={`${id}b`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#4f7cf5" />
          <stop offset="1" stopColor="#2557d6" />
        </linearGradient>
        <linearGradient id={`${id}t`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#5eead4" />
          <stop offset="1" stopColor="#14b8a6" />
        </linearGradient>
      </defs>
      <path d="M30 30 L13.03 46.97 A24 24 0 0 1 46.97 13.03 Z" fill={`url(#${id}b)`} />
      <path
        d="M30 30 L46.97 13.03 A24 24 0 0 1 13.03 46.97 Z"
        transform="translate(5 5)"
        fill={`url(#${id}t)`}
      />
    </svg>
  );
}

/** Mark + lowercase "splitzy" wordmark. `tone` is 'light' (dark text) or 'dark' (white text). */
export default function SplitzyLogo({ tone = 'light', size = 32 }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <SplitzyMark size={size} />
      <span
        className={`font-label text-[26px] leading-none font-extrabold tracking-[-0.04em] ${
          tone === 'dark' ? 'text-pure-white' : 'text-light-on-surface'
        }`}
      >
        splitzy
      </span>
    </span>
  );
}
