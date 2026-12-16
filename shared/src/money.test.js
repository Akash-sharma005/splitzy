import { toPaise, formatPaise, convertToInrPaise } from './money.js';

describe('toPaise', () => {
  test.each([
    ['300.50', 30050],
    ['0.29', 29],
    ['1,234.5', 123450],
    ['10', 1000],
    ['.5', 50],
    [300.5, 30050],
    [0.29, 29],
    ['-12.34', -1234],
  ])('%p → %p', (input, expected) => {
    expect(toPaise(input)).toBe(expected);
  });

  test('rejects garbage', () => {
    expect(() => toPaise('abc')).toThrow();
    expect(() => toPaise('')).toThrow();
    expect(() => toPaise(NaN)).toThrow();
  });
});

describe('formatPaise', () => {
  test('formats INR', () => {
    expect(formatPaise(30050)).toBe('₹300.50');
  });
  test('rejects non-integers', () => {
    expect(() => formatPaise(1.5)).toThrow();
  });
});

describe('convertToInrPaise', () => {
  test('converts with rate', () => {
    expect(convertToInrPaise(12.5, 83.25)).toBe(104063);
  });
});
