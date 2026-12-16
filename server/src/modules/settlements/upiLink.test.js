import { buildUpiLinks } from './upiLink.js';

test('builds a upi:// link with amount in rupees', () => {
  const { upi, apps } = buildUpiLinks({
    upiId: 'asha@okaxis',
    payeeName: 'Asha K',
    amountPaise: 30050,
    note: 'Goa trip',
  });
  const url = new URL(upi);
  expect(url.protocol).toBe('upi:');
  expect(url.searchParams.get('pa')).toBe('asha@okaxis');
  expect(url.searchParams.get('am')).toBe('300.50');
  expect(url.searchParams.get('cu')).toBe('INR');
  expect(url.searchParams.get('tn')).toBe('Goa trip');
  expect(apps.gpay.startsWith('tez://upi/pay?')).toBe(true);
});

test('rejects missing UPI ID and non-integer paise', () => {
  expect(() => buildUpiLinks({ upiId: '', amountPaise: 100 })).toThrow(/UPI/);
  expect(() => buildUpiLinks({ upiId: 'a@b', amountPaise: 1.5 })).toThrow();
});
