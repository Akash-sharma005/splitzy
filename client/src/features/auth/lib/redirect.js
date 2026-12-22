/**
 * Where to go after logging in. Only paths inside Splitzy are allowed, so a link like
 * /login?redirect=https://evil.example can't send people to another site.
 */
export function safeRedirect(value, fallback = '/app') {
  if (typeof value !== 'string' || !value.startsWith('/')) return fallback;
  // "//host" and "/\host" are treated as other sites by browsers.
  if (value.startsWith('//') || value.startsWith('/\\')) return fallback;
  // Don't bounce back to the auth pages themselves.
  if (/^\/(login|signup)(\/|\?|$)/.test(value)) return fallback;
  return value;
}

/** True for a ?redirect that points at the logged-in pages, as in old shared login links. */
export const isDashboardLink = (value) => /^\/app([/?#]|$)/.test(value ?? '');

/**
 * Where a logged-in person goes from the login/signup pages.
 * - Just logged in or signed up here: on to ?redirect, the welcome steps or the dashboard.
 * - Already logged in and opened the link directly: the homepage, except for links with
 *   their own purpose, like a group invite.
 * - Already logged in and came from a Splitzy page: the dashboard.
 */
export function leaveAuthPageTo({ justEntered, openedDirectly, pathname, redirect }) {
  if (justEntered && !redirect && pathname === '/signup') return '/welcome';
  if (!justEntered && openedDirectly) {
    const to = safeRedirect(redirect, '/');
    return isDashboardLink(to) ? '/' : to;
  }
  return safeRedirect(redirect);
}
