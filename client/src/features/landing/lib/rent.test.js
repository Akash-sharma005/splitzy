import { describe, expect, it } from 'vitest';
import { DEFAULT_RENT, computeRent } from './rent.js';

describe('computeRent', () => {
  it('shares add up exactly to the month total', () => {
    const r = computeRent(DEFAULT_RENT);
    expect(r.totalPaise).toBe((42000 + 6000 + 999 + 2340) * 100);
    expect(r.mates.reduce((a, m) => a + m.totalPaise, 0)).toBe(r.totalPaise);
  });

  it('master bedroom pays 1.3× the rent of the others', () => {
    const r = computeRent({ ...DEFAULT_RENT, rent: 33000, people: 3, master: true });
    // 13 + 10 + 10 = 33 shares of ₹33,000 → ₹13,000 / ₹10,000 / ₹10,000
    expect(r.mates.map((m) => m.rentPaise)).toEqual([1300000, 1000000, 1000000]);
    expect(r.mates[0].master).toBe(true);
  });

  it('splits evenly with the master toggle off', () => {
    const r = computeRent({ ...DEFAULT_RENT, rent: 30000, people: 3, master: false });
    expect(r.mates.map((m) => m.rentPaise)).toEqual([1000000, 1000000, 1000000]);
  });

  it('handles zero bills and every flat size', () => {
    for (let people = 2; people <= 6; people++) {
      const r = computeRent({ rent: 8500, people, maid: 0, wifi: 0, elec: 0, master: true });
      expect(r.mates).toHaveLength(people);
      expect(r.requests).toBe(people - 1);
      expect(r.mates.reduce((a, m) => a + m.totalPaise, 0)).toBe(850000);
    }
  });
});
