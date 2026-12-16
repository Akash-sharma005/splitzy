/**
 * Turn net balances into the fewest practical "who pays whom" transfers.
 * Greedy: repeatedly match the biggest debtor with the biggest creditor.
 * At most n-1 transfers for n people with non-zero balances.
 *
 * @param {Record<string, number>} balances userId → net paise (positive = is owed, negative = owes)
 * @returns {Array<{ from: string, to: string, amountPaise: number }>}
 */
export function simplifyDebts(balances) {
  const entries = Object.entries(balances);
  const total = entries.reduce((sum, [, v]) => sum + v, 0);
  if (total !== 0) throw new Error(`Balances must sum to zero, got ${total}`);

  // Sort by id first so the output is deterministic for equal amounts.
  entries.sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  const creditors = entries.filter(([, v]) => v > 0).map(([id, v]) => ({ id, amt: v }));
  const debtors = entries.filter(([, v]) => v < 0).map(([id, v]) => ({ id, amt: -v }));
  const byAmountDesc = (a, b) => b.amt - a.amt;

  const transfers = [];
  while (creditors.length && debtors.length) {
    creditors.sort(byAmountDesc);
    debtors.sort(byAmountDesc);
    const c = creditors[0];
    const d = debtors[0];
    const amt = Math.min(c.amt, d.amt);

    transfers.push({ from: d.id, to: c.id, amountPaise: amt });
    c.amt -= amt;
    d.amt -= amt;
    if (c.amt === 0) creditors.shift();
    if (d.amt === 0) debtors.shift();
  }
  return transfers;
}
