import { simplifyDebts } from './simplifyDebts.js';

const apply = (balances, transfers) => {
  const out = { ...balances };
  for (const t of transfers) {
    out[t.from] += t.amountPaise;
    out[t.to] -= t.amountPaise;
  }
  return out;
};

test('settles everyone to zero', () => {
  const balances = { a: 5000, b: -2000, c: -3000 };
  const t = simplifyDebts(balances);
  expect(Object.values(apply(balances, t)).every((v) => v === 0)).toBe(true);
  expect(t).toHaveLength(2);
});

test('chain A→B→C collapses to A→C', () => {
  const t = simplifyDebts({ a: -1000, b: 0, c: 1000 });
  expect(t).toEqual([{ from: 'a', to: 'c', amountPaise: 1000 }]);
});

test('at most n-1 transfers', () => {
  const balances = { a: 700, b: 300, c: -250, d: -250, e: -500 };
  const t = simplifyDebts(balances);
  expect(t.length).toBeLessThanOrEqual(4);
  expect(Object.values(apply(balances, t)).every((v) => v === 0)).toBe(true);
});

test('all settled → no transfers', () => {
  expect(simplifyDebts({ a: 0, b: 0 })).toEqual([]);
});

test('rejects balances that do not sum to zero', () => {
  expect(() => simplifyDebts({ a: 100, b: -99 })).toThrow(/zero/);
});
