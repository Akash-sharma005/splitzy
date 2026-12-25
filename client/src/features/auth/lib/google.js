// "Continue with Google" is not a call from the app: the whole page goes to our server, on to
// Google, and comes back logged in. When it didn't work it comes back with ?google=<why>.
/**
 * Turn this on once GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET are set on Render and a real login
 * worked. Until then nobody sees the button. To try it: open /api/v1/auth/google on the site.
 */
export const GOOGLE_ON = false;

const WHY = {
  password: 'You already have a Splitzy account with this email. Please log in with your password.',
  email: 'Google could not confirm the email of that account. Try another one, or use your email.',
  expired: 'That took too long. Please try Google again.',
  busy: 'Too many attempts. Please wait 15 minutes and try again.',
  off: 'Google login isn’t ready yet. Please use your email for now.',
};

/** What to say above the button. Nothing when there was no problem, or people changed their mind. */
export function googleMessage(why) {
  if (!why || why === 'cancelled') return null;
  return Object.hasOwn(WHY, why) ? WHY[why] : 'Google login didn’t work. Please try again.';
}

/** The address that starts it. `from` is the page to come back to when something goes wrong. */
export function googleAddress(from, redirect) {
  const query = new URLSearchParams({ from });
  if (redirect) query.set('redirect', redirect);
  return `/api/v1/auth/google?${query}`;
}

/** Google refuses to log people in inside the small browsers of other apps, like LinkedIn. */
export const isInsideAnotherApp = (userAgent = '') =>
  /LinkedInApp|FBAN|FBAV|Instagram|Snapchat|; wv\)/i.test(userAgent);
