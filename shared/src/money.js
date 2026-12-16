// Money is ALWAYS an integer number of paise. ₹300.50 → 30050. Never store decimals.

/**
 * Convert a rupee amount (number or string like "300.50") to integer paise.
 * Parses strings digit-by-digit so "0.29" can never become 28 through float error.
 */
export function toPaise(rupees) {
  if (typeof rupees === 'number') {
    if (!Number.isFinite(rupees)) throw new TypeError('Amount must be a finite number');
    return Math.round(rupees * 100);
  }
  const str = String(rupees).trim().replace(/,/g, '');
  const match = /^(-)?(\d*)(?:\.(\d{0,2})\d*)?$/.exec(str);
  if (!match || (match[2] === '' && match[3] === undefined)) {
    throw new TypeError(`Invalid amount: "${rupees}"`);
  }
  const [, sign, whole, frac = ''] = match;
  const paise = Number(whole || '0') * 100 + Number(frac.padEnd(2, '0'));
  return sign ? -paise : paise;
}

/** Integer paise → rupees as a number (for display maths only, never for storage). */
export function toRupees(paise) {
  assertPaise(paise);
  return paise / 100;
}

/** Format paise for display, e.g. 30050 → "₹300.50". */
export function formatPaise(paise, { currency = 'INR', locale = 'en-IN', showSign = false } = {}) {
  assertPaise(paise);
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
    signDisplay: showSign ? 'exceptZero' : 'auto',
  }).format(paise / 100);
}

export function isValidPaise(value) {
  return Number.isSafeInteger(value);
}

export function assertPaise(value) {
  if (!isValidPaise(value)) throw new TypeError(`Expected integer paise, got ${value}`);
}

/**
 * Convert a foreign amount to INR paise using a rate (1 unit of `currency` = `rate` INR).
 * originalAmount is in the foreign currency's major unit (e.g. 12.5 USD).
 */
export function convertToInrPaise(originalAmount, rate) {
  if (!(rate > 0)) throw new TypeError('Exchange rate must be positive');
  return Math.round(toPaise(originalAmount) * rate);
}
