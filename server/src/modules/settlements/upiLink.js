import { assertPaise } from '@splitzy/shared';

/**
 * Build a UPI deep link with the amount prefilled. No payment gateway involved:
 * the payer completes the payment in their UPI app, then taps "I've paid".
 *
 * @returns {{ upi: string, apps: Record<string,string> }}
 *   upi  – generic upi://pay link (Android picks an app; use as QR payload on desktop)
 *   apps – app-specific schemes, needed on iPhone where upi:// isn't routed
 */
export function buildUpiLinks({ upiId, payeeName, amountPaise, note }) {
  if (!upiId) throw new Error('Receiver has no UPI ID');
  assertPaise(amountPaise);
  if (amountPaise <= 0) throw new Error('Amount must be positive');

  const params = new URLSearchParams({
    pa: upiId,
    pn: payeeName || '',
    am: (amountPaise / 100).toFixed(2),
    cu: 'INR',
  });
  if (note) params.set('tn', note.slice(0, 50));
  const qs = params.toString();

  return {
    upi: `upi://pay?${qs}`,
    apps: {
      gpay: `tez://upi/pay?${qs}`,
      phonepe: `phonepe://pay?${qs}`,
      paytm: `paytmmp://pay?${qs}`,
    },
  };
}
