import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { useSlow } from '../../../hooks/useSlow.js';
import { firstCheck } from '../lib/firstCheck.js';
import { GOOGLE_ON, googleAddress, googleMessage, isInsideAnotherApp } from '../lib/google.js';
import { FormAlert } from './Fields.jsx';

/** "Continue with Google" and the "or" line above the form. `from` is 'login' or 'signup'. */
export default function GoogleButton({ from }) {
  const qc = useQueryClient();
  const [params, setParams] = useSearchParams();
  const why = params.get('google');
  const [message, setMessage] = useState(() => googleMessage(why));
  const [busy, setBusy] = useState(false);
  const slow = useSlow(busy);

  // Said once: not again after a reload or on the other form.
  useEffect(() => {
    if (!why) return;
    setParams(
      (now) => {
        now.delete('google');
        return now;
      },
      { replace: true },
    );
  }, [why, setParams]);

  // "Back" from Google can show this page exactly as it was left: busy.
  useEffect(() => {
    const again = (e) => e.persisted && setBusy(false);
    window.addEventListener('pageshow', again);
    return () => window.removeEventListener('pageshow', again);
  }, []);

  const go = async () => {
    if (isInsideAnotherApp(navigator.userAgent)) {
      setMessage(
        'Google login doesn’t work inside this app. Open www.splitzy.space in Chrome or Safari, or use your email below.',
      );
      return;
    }
    setMessage(null);
    setBusy(true);
    // Also wakes up the server, so nobody waits on an empty page.
    const user = await firstCheck(qc);
    if (user) return; // already logged in: GuestRoute takes them on
    window.location.assign(googleAddress(from, params.get('redirect')));
  };

  if (!GOOGLE_ON)
    return (
      message && (
        <div className="mt-7">
          <FormAlert>{message}</FormAlert>
        </div>
      )
    );

  return (
    <div className="mt-7 -mb-2 grid gap-5">
      <FormAlert>{message}</FormAlert>
      <div>
        <button type="button" onClick={go} disabled={busy} className="auth-google">
          {busy ? <span className="auth-google-wait" aria-hidden="true" /> : <GoogleLogo />}
          {busy ? 'Opening Google…' : 'Continue with Google'}
        </button>
        <p
          role="status"
          className={slow ? 'mt-3 text-center text-[14px] text-[#5c667a]' : 'sr-only'}
        >
          {slow && 'Splitzy is waking up. This can take up to a minute.'}
        </p>
      </div>
      <div className="flex items-center gap-4 text-[13px] text-[#5c667a]">
        <span className="h-px flex-1 bg-[#e2e6ee]" />
        or use your email
        <span className="h-px flex-1 bg-[#e2e6ee]" />
      </div>
    </div>
  );
}

/** Google's own logo. Its rules say: these colours, on white. */
const GoogleLogo = () => (
  <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
    <path
      fill="#EA4335"
      d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
    />
    <path
      fill="#4285F4"
      d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
    />
    <path
      fill="#FBBC05"
      d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
    />
    <path
      fill="#34A853"
      d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
    />
  </svg>
);
