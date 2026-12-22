import { describe, expect, it } from 'vitest';
import { balanceTilt } from './balanceTilt.js';
import { firstName, greetingFor } from './greeting.js';

describe('greetingFor', () => {
  it('changes at 5, 12 and 17', () => {
    expect([4, 5, 11, 12, 16, 17, 23].map(greetingFor)).toEqual([
      'Good evening',
      'Good morning',
      'Good morning',
      'Good afternoon',
      'Good afternoon',
      'Good evening',
      'Good evening',
    ]);
  });
});

describe('firstName', () => {
  it('uses the first word, or a friendly fallback', () => {
    expect(firstName('  Priya  Nair ')).toBe('Priya');
    expect(firstName('')).toBe('there');
    expect(firstName(undefined)).toBe('there');
  });
});

describe('balanceTilt', () => {
  it('is level when settled up or equal', () => {
    expect(balanceTilt(0, 0)).toBe(0);
    expect(balanceTilt(5000, 5000)).toBe(0);
  });
  it('leans to the heavier side, up to 12 degrees', () => {
    expect(balanceTilt(1000, 0)).toBe(12);
    expect(balanceTilt(0, 1000)).toBe(-12);
    expect(balanceTilt(3000, 1000)).toBe(6);
  });
});
