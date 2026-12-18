import { describe, expect, it } from 'vitest';
import {
  DEFAULT_EXPENSES,
  DEFAULT_PEOPLE,
  addPerson,
  computeGroup,
  parseRupees,
  randomExpenses,
} from './playground.js';

const sum = (a) => a.reduce((x, y) => x + y, 0);

describe('computeGroup', () => {
  it('balances always sum to exactly zero paise', () => {
    const { net } = computeGroup(DEFAULT_PEOPLE, DEFAULT_EXPENSES);
    expect(sum(net)).toBe(0);
    net.forEach((v) => expect(Number.isInteger(v)).toBe(true));
  });

  it('splits an uneven bill to the paisa (₹1,000 three ways)', () => {
    const people = DEFAULT_PEOPLE.slice(0, 3);
    const { net } = computeGroup(people, [{ id: 1, amountPaise: 100000, paidBy: 0 }]);
    // Akash paid 100000 and owes his own 33334 share; the others owe 33333 each.
    expect(net).toEqual([66666, -33333, -33333]);
  });

  it('simplified payments settle everyone, in fewer moves than raw IOUs', () => {
    const { net, raw, simple } = computeGroup(DEFAULT_PEOPLE, DEFAULT_EXPENSES);
    expect(simple.length).toBeLessThanOrEqual(DEFAULT_PEOPLE.length - 1);
    expect(simple.length).toBeLessThanOrEqual(raw.length);
    const after = [...net];
    simple.forEach(([from, to, amt]) => {
      after[from] += amt;
      after[to] -= amt;
    });
    expect(after.every((v) => v === 0)).toBe(true);
  });

  it('raw edges also settle everyone', () => {
    const { net, raw } = computeGroup(DEFAULT_PEOPLE, DEFAULT_EXPENSES);
    const after = [...net];
    raw.forEach(([from, to, amt]) => {
      after[from] += amt;
      after[to] -= amt;
    });
    expect(after.every((v) => v === 0)).toBe(true);
  });

  it('handles a group with no expenses', () => {
    const { net, raw, simple } = computeGroup(DEFAULT_PEOPLE, []);
    expect(net).toEqual([0, 0, 0, 0]);
    expect(raw).toEqual([]);
    expect(simple).toEqual([]);
  });

  it('stays exact for random bills with paise', () => {
    let seed = 7;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let run = 0; run < 50; run++) {
      let id = 0;
      const exps = randomExpenses(DEFAULT_PEOPLE, () => id++, random);
      expect(sum(computeGroup(DEFAULT_PEOPLE, exps).net)).toBe(0);
    }
  });
});

describe('parseRupees', () => {
  it('turns rupee text into integer paise without float error', () => {
    expect(parseRupees('1850.50')).toBe(185050);
    expect(parseRupees('0.29')).toBe(29);
    expect(parseRupees('1,200')).toBe(120000);
  });
  it('rejects empty, zero, negative, junk and too-large amounts', () => {
    ['', '0', '-5', 'abc', '200000.01'].forEach((v) => expect(parseRupees(v)).toBe(0));
  });
});

describe('addPerson', () => {
  it('gives a new friend an unused colour', () => {
    const next = addPerson(DEFAULT_PEOPLE, 'Kabir', 9);
    expect(next).toHaveLength(5);
    const colours = next.map((p) => p.color);
    expect(new Set(colours).size).toBe(5);
  });
});
