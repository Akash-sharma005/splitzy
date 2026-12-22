import { buildUpiLinks } from './upi.js';

const asha = { upiId: 'asha@okaxis', payeeName: 'Asha K' };

test('builds a upi:// link with amount in rupees', () => {
  const { upi, apps } = buildUpiLinks({ ...asha, amountPaise: 30050, note: 'Goa trip' });
  expect(upi).toBe('upi://pay?pa=asha@okaxis&pn=Asha%20K&am=300.50&cu=INR&tn=Goa%20trip');
  expect(apps.gpay.startsWith('tez://upi/pay?')).toBe(true);
});

test('leaves the amount out when there is none, and knows the iPhone addresses', () => {
  const qs = 'pa=asha@okaxis&pn=Asha%20K&cu=INR';
  expect(buildUpiLinks(asha).apps.phonepe).toBe(`phonepe://pay?${qs}`);
  expect(buildUpiLinks({ ...asha, iphone: true }).apps).toEqual({
    gpay: `gpay://upi/pay?${qs}`,
    phonepe: `phonepe://pay?${qs}`,
    paytm: `paytmmp://upi/pay?${qs}`,
  });
});

test('a name cannot add its own fields to the link', () => {
  const { upi } = buildUpiLinks({ ...asha, payeeName: 'A&am=1&pa=x@y', amountPaise: 100 });
  const params = new URL(upi).searchParams;
  expect(params.getAll('pa')).toEqual(['asha@okaxis']);
  expect(params.getAll('am')).toEqual(['1.00']);
});

test('rejects missing UPI ID and wrong amounts', () => {
  expect(() => buildUpiLinks({ upiId: '', amountPaise: 100 })).toThrow(/UPI/);
  expect(() => buildUpiLinks({ ...asha, amountPaise: 1.5 })).toThrow();
  expect(() => buildUpiLinks({ ...asha, amountPaise: 0 })).toThrow(/positive/);
});
