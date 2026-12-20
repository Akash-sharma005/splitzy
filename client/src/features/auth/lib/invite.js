/**
 * Get the invite token from what someone pasted: a full link (…/invite/<token>) or the
 * token on its own. Returns null if it doesn't look like either.
 */
export function inviteTokenFrom(input) {
  const text = String(input || '').trim();
  if (!text) return null;
  const fromLink = text.match(/\/invite\/([A-Za-z0-9_-]{8,})\/?(?:[?#].*)?$/);
  if (fromLink) return fromLink[1];
  return /^[A-Za-z0-9_-]{8,}$/.test(text) ? text : null;
}
