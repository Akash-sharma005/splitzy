/**
 * Where to go after logging in. Only paths inside Splitzy are allowed, so a link like
 * /login?redirect=https://evil.example can't send people to another site.
 */
export function safeRedirect(value, fallback = '/dashboard') {
  if (typeof value !== 'string' || !value.startsWith('/')) return fallback;
  // "//host" and "/\host" are treated as other sites by browsers.
  if (value.startsWith('//') || value.startsWith('/\\')) return fallback;
  // Don't bounce back to the auth pages themselves.
  if (/^\/(login|signup)(\/|\?|$)/.test(value)) return fallback;
  return value;
}
