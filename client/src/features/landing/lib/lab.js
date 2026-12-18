import { convertToInrPaise } from '@splitzy/shared';

// Sample rates for the demo only (1 unit = ₹rate). The real app fetches live rates.
export const SAMPLE_RATES = { USD: 84, EUR: 91.2, THB: 2.46, AED: 22.87, GBP: 106.5, SGD: 62.4 };

export const FX_QUICK = [
  { amount: '42', currency: 'USD', label: '🇺🇸 $42 Uber' },
  { amount: '900', currency: 'THB', label: '🇹🇭 ฿900 massage' },
  { amount: '30', currency: 'EUR', label: '🇪🇺 €30 museum' },
  { amount: '150', currency: 'AED', label: '🇦🇪 AED 150 desert safari' },
];

/** "42", "USD" → 352800 paise. Bad input → 0. */
export function toInr(amount, currency) {
  const n = Number(amount);
  if (!Number.isFinite(n) || n <= 0) return 0;
  return convertToInrPaise(String(amount), SAMPLE_RATES[currency]);
}

export const TRIP_BUDGET_PAISE = 2400000;

/** 'ok' below 80%, 'warn' from 80%, 'over' from 100%. */
export function budgetLevel(spentPaise, budgetPaise = TRIP_BUDGET_PAISE) {
  const k = spentPaise / budgetPaise;
  return k >= 1 ? 'over' : k >= 0.8 ? 'warn' : 'ok';
}
