import { SPLIT_TYPES } from './constants.js';
import { assertPaise } from './money.js';

export class SplitError extends Error {
  constructor(message) {
    super(message);
    this.name = 'SplitError';
  }
}

/**
 * Turn a split request into final per-person paise amounts.
 * Used for the live preview on the frontend AND the authoritative calculation on the backend.
 *
 * Guarantees: every amountPaise is an integer and they sum EXACTLY to amountPaise.
 * Leftover paise from uneven division go one each to participants in the order given.
 *
 * @param {object} input
 * @param {number} input.amountPaise    total, integer paise > 0
 * @param {string} input.splitType      'equal' | 'exact' | 'percent' | 'shares'
 * @param {Array<{user: string, amountPaise?: number, percent?: number, shares?: number}>} input.participants
 * @returns {Array<{user: string, amountPaise: number, percent?: number, shares?: number}>}
 */
export function calculateSplits({ amountPaise, splitType, participants }) {
  assertPaise(amountPaise);
  if (amountPaise <= 0) throw new SplitError('Amount must be greater than zero');
  if (!Array.isArray(participants) || participants.length === 0) {
    throw new SplitError('At least one person must be part of the split');
  }
  const users = participants.map((p) => String(p.user));
  if (new Set(users).size !== users.length) throw new SplitError('A person appears twice');

  switch (splitType) {
    case SPLIT_TYPES.EQUAL:
      return splitByWeights(amountPaise, participants, () => 1);

    case SPLIT_TYPES.EXACT: {
      const total = participants.reduce((sum, p) => {
        assertPaise(p.amountPaise);
        if (p.amountPaise < 0) throw new SplitError('Amounts cannot be negative');
        return sum + p.amountPaise;
      }, 0);
      if (total !== amountPaise) {
        throw new SplitError(`Exact amounts add up to ${total}, expected ${amountPaise}`);
      }
      return participants.map((p) => ({ user: p.user, amountPaise: p.amountPaise }));
    }

    case SPLIT_TYPES.PERCENT: {
      // Work in hundredths of a percent so 33.33 + 33.33 + 33.34 is exact.
      const basisPoints = participants.map((p) => Math.round(Number(p.percent) * 100));
      if (basisPoints.some((bp) => !Number.isFinite(bp) || bp < 0)) {
        throw new SplitError('Percentages must be zero or more');
      }
      const totalBp = basisPoints.reduce((a, b) => a + b, 0);
      if (totalBp !== 10000)
        throw new SplitError(`Percentages add up to ${totalBp / 100}%, expected 100%`);
      return splitByWeights(amountPaise, participants, (_p, i) => basisPoints[i]).map((s, i) => ({
        ...s,
        percent: basisPoints[i] / 100,
      }));
    }

    case SPLIT_TYPES.SHARES: {
      participants.forEach((p) => {
        if (!Number.isInteger(p.shares) || p.shares < 0) {
          throw new SplitError('Shares must be whole numbers, zero or more');
        }
      });
      if (participants.every((p) => p.shares === 0))
        throw new SplitError('Total shares must be more than zero');
      return splitByWeights(amountPaise, participants, (p) => p.shares).map((s, i) => ({
        ...s,
        shares: participants[i].shares,
      }));
    }

    default:
      throw new SplitError(`Unknown split type: ${splitType}`);
  }
}

/**
 * Divide amountPaise proportionally to integer weights, flooring each share,
 * then hand out the leftover paise one each, in participant order, to those with weight > 0.
 */
function splitByWeights(amountPaise, participants, weightOf) {
  const weights = participants.map((p, i) => weightOf(p, i));
  const totalWeight = weights.reduce((a, b) => a + b, 0);
  const amounts = weights.map((w) => Math.floor((amountPaise * w) / totalWeight));

  let leftover = amountPaise - amounts.reduce((a, b) => a + b, 0);
  for (let i = 0; leftover > 0; i = (i + 1) % amounts.length) {
    if (weights[i] > 0) {
      amounts[i] += 1;
      leftover -= 1;
    }
  }
  return participants.map((p, i) => ({ user: p.user, amountPaise: amounts[i] }));
}
