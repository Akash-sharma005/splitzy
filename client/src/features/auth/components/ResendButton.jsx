import { useEffect, useState } from 'react';

const RESEND_SECONDS = 30;

/** "Resend link" / "Resend code", with a short wait after each email. */
export default function ResendButton({ label, busy, onResend, waitFirst = true, className = '' }) {
  const [left, setLeft] = useState(waitFirst ? RESEND_SECONDS : 0);
  useEffect(() => {
    if (left <= 0) return undefined;
    const id = setTimeout(() => setLeft((n) => n - 1), 1000);
    return () => clearTimeout(id);
  }, [left]);

  return (
    <button
      type="button"
      disabled={left > 0 || busy}
      onClick={() => {
        onResend();
        setLeft(RESEND_SECONDS);
      }}
      className={`h-12 w-full rounded-full border border-[#e2e6ee] bg-white text-[15px] font-semibold text-[#161c26] transition-colors enabled:hover:border-[#2557d6] enabled:hover:text-[#2557d6] disabled:cursor-not-allowed disabled:text-[#98a1b3] ${className}`}
    >
      {left > 0 ? `${label} in ${left}s` : busy ? 'Sending…' : label}
    </button>
  );
}
