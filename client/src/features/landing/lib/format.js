import { formatPaise } from '@splitzy/shared';

/** 120000 → "₹1,200.00" */
export const rupees = (paise) => formatPaise(paise);

/** 120000 → "₹1,200" (rounded to whole rupees, for compact labels) */
export const wholeRupees = (paise) => `₹${Math.round(paise / 100).toLocaleString('en-IN')}`;

/** -120000 → "−₹1,200.00" (true minus sign, for balances) */
export const signedRupees = (paise) => (paise < 0 ? `−${rupees(-paise)}` : rupees(paise));
