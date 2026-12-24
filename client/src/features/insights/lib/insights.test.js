import { describe, expect, it } from 'vitest';
import { labelStep, runningTotal, shortRupees, ticksFor } from './chart.js';
import { everyDay, monthFrom, monthName, shiftMonth, todayInIndia } from './months.js';

describe('months', () => {
  it('follows the clock in India', () => {
    expect(todayInIndia(new Date('2026-12-31T18:29:00Z'))).toBe('2026-12-31');
    expect(todayInIndia(new Date('2026-12-31T18:30:00Z'))).toBe('2027-01-01');
  });
  it('goes over the new year', () => {
    expect(shiftMonth('2026-01', -1)).toBe('2025-12');
    expect(shiftMonth('2026-12', 1)).toBe('2027-01');
  });
  it('only opens real months up to now', () => {
    const today = '2026-12-23';
    expect(monthFrom('2026-10', today)).toBe('2026-10');
    for (const wrong of [null, '', 'abc', '2026-13', '2027-01']) {
      expect(monthFrom(wrong, today)).toBe('2026-12');
    }
  });
  it('names the year only when it is another one', () => {
    expect(monthName('2026-11', '2026-12-23')).toBe('November');
    expect(monthName('2025-12', '2026-12-23')).toBe('December 2025');
  });
  it('fills in the days without expenses', () => {
    const daily = [
      { date: '2026-11-29', amountPaise: 500 },
      { date: '2026-12-01', amountPaise: 700 },
    ];
    expect(everyDay(daily, '2026-12-02').map((d) => d.amountPaise)).toEqual([500, 0, 700, 0]);
    expect(everyDay(daily, '2026-12-02')[0].label).toBe('29 Nov');
    expect(everyDay([], '2026-12-02')).toEqual([]);
  });
});

describe('charts', () => {
  it('uses round steps that reach the top', () => {
    expect(ticksFor(1585000)).toEqual([0, 1000000, 2000000]);
    for (const max of [0, 1, 99, 12345, 4000000, 999999999]) {
      const ticks = ticksFor(max);
      expect(ticks.at(-1)).toBeGreaterThanOrEqual(max);
      expect(ticks.length).toBeGreaterThan(1);
      expect(ticks.length).toBeLessThan(6);
    }
  });
  it('writes short rupees', () => {
    expect([50000, 1250000, 15000000, 2000000000].map(shortRupees)).toEqual([
      '₹500',
      '₹12.5k',
      '₹1.5L',
      '₹2Cr',
    ]);
  });
  it('adds up day by day', () => {
    expect(runningTotal([3, 0, 2])).toEqual([3, 3, 5]);
  });
  it('leaves room between the labels', () => {
    expect(labelStep(31, 2, 330)).toBe(7);
    expect(labelStep(4, 6, 330)).toBe(1);
    expect(labelStep(400, 6, 330)).toBeGreaterThan(60);
  });
});
