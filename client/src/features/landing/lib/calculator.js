import { calculateSplits, SPLIT_TYPES } from '@splitzy/shared';

export const BILL_PAISE = 360000; // Toit Brewpub, ₹3,600

export const CALC_PEOPLE = [
  {
    id: 'akash',
    name: 'Akash',
    letter: 'A',
    color: '#2557D6',
    avatar: 'bg-light-primary text-light-on-primary',
  },
  {
    id: 'priya',
    name: 'Priya',
    letter: 'P',
    color: '#0F766E',
    avatar: 'bg-mint-soft text-mint-jade',
  },
  {
    id: 'rahul',
    name: 'Rahul',
    letter: 'R',
    color: '#B45309',
    avatar: 'bg-saffron-soft text-saffron-amber',
  },
];

export const CALC_MODES = [
  { id: SPLIT_TYPES.EQUAL, label: 'Equal' },
  { id: SPLIT_TYPES.EXACT, label: 'Exact ₹' },
  { id: SPLIT_TYPES.PERCENT, label: 'Percent' },
  { id: SPLIT_TYPES.SHARES, label: 'Shares' },
];

// Sample inputs per mode (same numbers as the design).
const INPUTS = {
  equal: [{}, {}, {}],
  exact: [{ amountPaise: 145000 }, { amountPaise: 115000 }, { amountPaise: 100000 }],
  percent: [{ percent: 40 }, { percent: 35 }, { percent: 25 }],
  shares: [{ shares: 2 }, { shares: 1 }, { shares: 1 }],
};

/** Each person's share for a split mode, with the small tag shown next to it. */
export function calculatorRows(mode) {
  const splits = calculateSplits({
    amountPaise: BILL_PAISE,
    splitType: mode,
    participants: CALC_PEOPLE.map((p, i) => ({ user: p.id, ...INPUTS[mode][i] })),
  });
  return CALC_PEOPLE.map((p, i) => {
    const s = splits[i];
    const tag =
      mode === 'equal'
        ? `${((s.amountPaise / BILL_PAISE) * 100).toFixed(1)}%`
        : mode === 'exact'
          ? 'Exact'
          : mode === 'percent'
            ? `${s.percent}%`
            : `${s.shares} share${s.shares === 1 ? '' : 's'}`;
    return { ...p, amountPaise: s.amountPaise, tag };
  });
}
