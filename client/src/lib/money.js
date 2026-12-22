import { formatPaise } from '@splitzy/shared';

/** ₹600 or ₹600.50: paise are only shown when there are some. */
export const rupees = (paise) => formatPaise(paise).replace(/\.00$/, '');

/** +₹600 or −₹600, for what a balance means to me. */
export const signedRupees = (paise) => (paise > 0 ? '+' : '−') + rupees(Math.abs(paise));

/** Colour class for a balance: green when I get money, orange when I owe, none at zero. */
export const toneOf = (paise) => (paise > 0 ? 'pos' : paise < 0 ? 'neg' : undefined);
