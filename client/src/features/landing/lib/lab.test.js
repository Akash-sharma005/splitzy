import { describe, expect, it } from 'vitest';
import { budgetLevel, toInr } from './lab.js';
import { calculatorRows } from './calculator.js';
import { storyState } from './story.js';

describe('toInr', () => {
  it('converts the sample currencies to integer paise', () => {
    expect(toInr('42', 'USD')).toBe(352800);
    expect(toInr('900', 'THB')).toBe(221400);
  });
  it('treats empty or bad amounts as zero', () => {
    expect(toInr('', 'USD')).toBe(0);
    expect(toInr('-3', 'EUR')).toBe(0);
  });
});

describe('budgetLevel', () => {
  it('warns at 80% and flags at 100%', () => {
    expect(budgetLevel(1919900)).toBe('ok');
    expect(budgetLevel(1920000)).toBe('warn');
    expect(budgetLevel(2400000)).toBe('over');
  });
});

describe('calculatorRows', () => {
  it.each(['equal', 'exact', 'percent', 'shares'])('%s split adds up to ₹3,600', (mode) => {
    const rows = calculatorRows(mode);
    expect(rows.reduce((a, r) => a + r.amountPaise, 0)).toBe(360000);
  });
  it('matches the design numbers', () => {
    expect(calculatorRows('percent').map((r) => r.amountPaise)).toEqual([144000, 126000, 90000]);
    expect(calculatorRows('shares').map((r) => r.tag)).toEqual(['2 shares', '1 share', '1 share']);
  });
});

describe('storyState', () => {
  it('walks four steps and settles ₹3,600 → ₹2,400 → ₹0', () => {
    expect(storyState(0)).toMatchObject({ step: 0, owedPaise: 360000, done: false });
    expect(storyState(0.3).step).toBe(1);
    expect(storyState(0.5)).toMatchObject({ step: 2, owedPaise: 240000 });
    expect(storyState(1)).toEqual({ step: 3, owedPaise: 0, paid: [true, true, true], done: true });
  });
  it('keeps the balance in whole paise and never goes up', () => {
    let last = Infinity;
    for (let p = 0; p <= 1; p += 0.01) {
      const { owedPaise } = storyState(p);
      expect(Number.isInteger(owedPaise)).toBe(true);
      expect(owedPaise).toBeLessThanOrEqual(last);
      last = owedPaise;
    }
  });
});
