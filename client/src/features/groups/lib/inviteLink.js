const DAY = 24 * 60 * 60 * 1000;

export const inviteUrl = (token, origin = window.location.origin) => `${origin}/invite/${token}`;

/** Shorter version to show on screen: no "https://www.". */
export const shortUrl = (url) => url.replace(/^https?:\/\/(www\.)?/, '');

/** Opens WhatsApp (app or web) with the message ready; you pick who gets it. */
export const whatsAppUrl = (groupName, url) =>
  `https://wa.me/?text=${encodeURIComponent(`Join “${groupName}” on Splitzy: ${url}`)}`;

export function expiryText(expiresAt, now = Date.now()) {
  const days = Math.ceil((new Date(expiresAt) - now) / DAY);
  return days <= 1 ? 'The link stops working today.' : `The link works for ${days} days.`;
}
