import { formatPaise } from '@splitzy/shared';

/** ₹600 or ₹600.50: paise are only shown when there are some. */
export const rupees = (paise) => formatPaise(paise).replace(/\.00$/, '');
