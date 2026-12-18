import { calculateSplits, SPLIT_TYPES } from '@splitzy/shared';

export const FLATMATES = ['Akash', 'Priya', 'Rahul', 'Sneha', 'Kabir', 'Ananya'];

export const DEFAULT_RENT = {
  rent: 42000,
  people: 3,
  maid: 6000,
  wifi: 999,
  elec: 2340,
  master: true,
};

/**
 * Split a month of flat costs. Inputs are whole rupees from the sliders.
 * Rent goes by shares (master bedroom = 13 shares vs 10 = 1.3×); bills split equally.
 * Returns integer paise that always add up to the exact total.
 */
export function computeRent({ rent, people, maid, wifi, elec, master }) {
  const rentPaise = rent * 100;
  const billsPaise = (maid + wifi + elec) * 100;
  const mates = FLATMATES.slice(0, people);
  const rentShares = split(rentPaise, SPLIT_TYPES.SHARES, mates, (i) =>
    master && i === 0 ? 13 : 10,
  );
  const billShares = split(billsPaise, SPLIT_TYPES.EQUAL, mates);
  return {
    totalPaise: rentPaise + billsPaise,
    requests: people - 1,
    mates: mates.map((name, i) => ({
      name,
      rentPaise: rentShares[i],
      billsPaise: billShares[i],
      totalPaise: rentShares[i] + billShares[i],
      master: master && i === 0,
    })),
  };
}

function split(amountPaise, splitType, mates, sharesOf) {
  if (amountPaise === 0) return mates.map(() => 0);
  return calculateSplits({
    amountPaise,
    splitType,
    participants: mates.map((name, i) => ({ user: name, shares: sharesOf?.(i) })),
  }).map((s) => s.amountPaise);
}
