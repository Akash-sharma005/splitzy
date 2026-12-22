import { describe, expect, test } from 'vitest';
import { signedRupees, toneOf } from '../../../lib/money.js';
import { friendColors, owesWords } from './friends.js';

describe('friends', () => {
  test('a friend keeps their colour when the order changes', () => {
    const [a, b, c] = ['1', '2', '3'].map((id) => ({ id }));
    expect(friendColors([c, a, b])).toEqual(friendColors([a, b, c]));
    expect(new Set(Object.values(friendColors([a, b, c]))).size).toBe(3);
  });

  test('says who owes, in words, sign and colour', () => {
    expect([500, -500, 0].map(owesWords)).toEqual(['owes you', 'you owe', 'settled up']);
    expect([60000, -60050].map(signedRupees)).toEqual(['+₹600', '−₹600.50']);
    expect([1, -1, 0].map(toneOf)).toEqual(['pos', 'neg', undefined]);
  });
});
