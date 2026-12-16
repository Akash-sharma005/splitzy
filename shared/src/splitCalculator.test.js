import { calculateSplits, SplitError } from './splitCalculator.js';

const sum = (splits) => splits.reduce((a, s) => a + s.amountPaise, 0);

describe('equal', () => {
  test('even split', () => {
    const r = calculateSplits({
      amountPaise: 900,
      splitType: 'equal',
      participants: [{ user: 'a' }, { user: 'b' }, { user: 'c' }],
    });
    expect(r.map((s) => s.amountPaise)).toEqual([300, 300, 300]);
  });

  test('leftover paise go one each in order', () => {
    const r = calculateSplits({
      amountPaise: 1000,
      splitType: 'equal',
      participants: [{ user: 'a' }, { user: 'b' }, { user: 'c' }],
    });
    expect(r.map((s) => s.amountPaise)).toEqual([334, 333, 333]);
    expect(sum(r)).toBe(1000);
  });
});

describe('exact', () => {
  test('accepts amounts that add up', () => {
    const r = calculateSplits({
      amountPaise: 1000,
      splitType: 'exact',
      participants: [
        { user: 'a', amountPaise: 700 },
        { user: 'b', amountPaise: 300 },
      ],
    });
    expect(sum(r)).toBe(1000);
  });

  test('rejects amounts that do not add up', () => {
    expect(() =>
      calculateSplits({
        amountPaise: 1000,
        splitType: 'exact',
        participants: [
          { user: 'a', amountPaise: 700 },
          { user: 'b', amountPaise: 200 },
        ],
      }),
    ).toThrow(SplitError);
  });
});

describe('percent', () => {
  test('33.33 / 33.33 / 33.34', () => {
    const r = calculateSplits({
      amountPaise: 10001,
      splitType: 'percent',
      participants: [
        { user: 'a', percent: 33.33 },
        { user: 'b', percent: 33.33 },
        { user: 'c', percent: 33.34 },
      ],
    });
    expect(sum(r)).toBe(10001);
    expect(r[2].percent).toBe(33.34);
  });

  test('rejects not 100%', () => {
    expect(() =>
      calculateSplits({
        amountPaise: 1000,
        splitType: 'percent',
        participants: [
          { user: 'a', percent: 50 },
          { user: 'b', percent: 40 },
        ],
      }),
    ).toThrow(/100%/);
  });
});

describe('shares', () => {
  test('2:1 split with leftover', () => {
    const r = calculateSplits({
      amountPaise: 1000,
      splitType: 'shares',
      participants: [
        { user: 'a', shares: 2 },
        { user: 'b', shares: 1 },
      ],
    });
    expect(r.map((s) => s.amountPaise)).toEqual([667, 333]);
  });

  test('zero-share participant gets nothing, even from leftover', () => {
    const r = calculateSplits({
      amountPaise: 1001,
      splitType: 'shares',
      participants: [
        { user: 'a', shares: 0 },
        { user: 'b', shares: 1 },
        { user: 'c', shares: 1 },
      ],
    });
    expect(r.map((s) => s.amountPaise)).toEqual([0, 501, 500]);
  });
});

test('rejects duplicate users', () => {
  expect(() =>
    calculateSplits({
      amountPaise: 100,
      splitType: 'equal',
      participants: [{ user: 'a' }, { user: 'a' }],
    }),
  ).toThrow(/twice/);
});
