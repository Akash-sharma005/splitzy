import { assertPaise } from './money.js';

// URLSearchParams writes a space as "+" and "@" as "%40"; some UPI apps show those as they are.
const queryOf = (params) =>
  new URLSearchParams(params).toString().replace(/\+/g, '%20').replace(/%40/g, '@');

/**
 * Build UPI links. No payment gateway involved: the payer completes the payment in their
 * UPI app, then taps "I've paid".
 *
 * Leave out amountPaise and the payer types the amount in their app. Google Pay is reported to
 * refuse links that carry an amount to a personal UPI ID, so the app buttons don't send one.
 *
 * @returns {{ upi: string, apps: Record<string,string> }}
 *   upi  – generic upi://pay link, also what the QR code holds
 *   apps – opens one app; `iphone` picks the addresses that work there
 */
export function buildUpiLinks({ upiId, payeeName, amountPaise, note, iphone = false }) {
  if (!upiId) throw new Error('Receiver has no UPI ID');
  const params = { pa: upiId, pn: payeeName || '' };
  if (amountPaise !== undefined) {
    assertPaise(amountPaise);
    if (amountPaise <= 0) throw new Error('Amount must be positive');
    params.am = (amountPaise / 100).toFixed(2);
  }
  params.cu = 'INR';
  if (note) params.tn = note.slice(0, 50);
  const qs = queryOf(params);

  return {
    upi: `upi://pay?${qs}`,
    apps: {
      gpay: `${iphone ? 'gpay' : 'tez'}://upi/pay?${qs}`,
      phonepe: `phonepe://pay?${qs}`,
      paytm: `paytmmp://${iphone ? 'upi/' : ''}pay?${qs}`,
    },
  };
}
