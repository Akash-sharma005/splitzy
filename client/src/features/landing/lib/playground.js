import { calculateSplits, simplifyDebts, SPLIT_TYPES, toPaise } from '@splitzy/shared';

export const PERSON_COLORS = ['#2557D6', '#0F766E', '#B45309', '#7c3aed', '#db2777', '#0891b2'];

export const DEFAULT_PEOPLE = ['Akash', 'Priya', 'Rahul', 'Sneha'].map((name, i) => ({
  id: i,
  name,
  color: PERSON_COLORS[i],
}));

// [emoji, description, amountPaise, index of payer in DEFAULT_PEOPLE]
export const PRESET_EXPENSES = [
  ['🏡', 'Villa, 2 nights', 1200000, 0],
  ['🛵', 'Scooter rentals', 240000, 2],
  ['🦞', 'Seafood at Britto’s', 360000, 1],
  ['⛽', 'Petrol', 100000, 3],
  ['🍹', 'Beach shack', 185050, 1],
];

export const DEFAULT_EXPENSES = PRESET_EXPENSES.map(([emoji, desc, amountPaise, payer], i) => ({
  id: i,
  emoji,
  desc,
  amountPaise,
  paidBy: DEFAULT_PEOPLE[payer].id,
}));

/**
 * Work out balances for the demo group. Every expense is split equally between everyone
 * using the same calculateSplits the real app uses, so shares are exact integer paise.
 *
 * @returns {{ net: number[], raw: Array<[number, number, number]>, simple: Array<[number, number, number]> }}
 *   net[i]: paise person i is owed (+) or owes (−); always sums to 0.
 *   raw: pairwise "i pays j amount" after netting each pair (who owes whom).
 *   simple: the fewest payments, from simplifyDebts.
 *   Edges use indexes into `people`.
 */
export function computeGroup(people, expenses) {
  const n = people.length;
  const index = new Map(people.map((p, i) => [p.id, i]));
  const net = Array(n).fill(0);
  const owe = Array.from({ length: n }, () => Array(n).fill(0));

  for (const e of expenses) {
    const payer = index.get(e.paidBy);
    if (payer === undefined || n === 0) continue;
    const shares = calculateSplits({
      amountPaise: e.amountPaise,
      splitType: SPLIT_TYPES.EQUAL,
      participants: people.map((p) => ({ user: String(p.id) })),
    });
    net[payer] += e.amountPaise;
    shares.forEach((s, i) => {
      net[i] -= s.amountPaise;
      if (i !== payer) owe[i][payer] += s.amountPaise;
    });
  }

  const raw = [];
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const d = owe[i][j] - owe[j][i];
      if (d > 0) raw.push([i, j, d]);
      else if (d < 0) raw.push([j, i, -d]);
    }
  }

  const balances = Object.fromEntries(people.map((p, i) => [String(p.id), net[i]]));
  const simple = simplifyDebts(balances).map((t) => [
    index.get(Number(t.from)),
    index.get(Number(t.to)),
    t.amountPaise,
  ]);

  return { net, raw, simple };
}

/** Node positions on an ellipse inside the 520×420 graph. */
export function layoutNodes(count, cx = 260, cy = 208) {
  const r = count <= 3 ? 118 : 128;
  return Array.from({ length: count }, (_, i) => {
    const a = -Math.PI / 2 + (i / count) * Math.PI * 2;
    return [cx + Math.cos(a) * r * 1.25, cy + Math.sin(a) * r];
  });
}

/** Curved edge from node a to node b, with where to put its label. */
export function edgePath([x1, y1], [x2, y2], curved) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const off = curved ? 28 : 18;
  const mx = (x1 + x2) / 2 - uy * off;
  const my = (y1 + y2) / 2 + ux * off;
  const sx = x1 + ux * 36;
  const sy = y1 + uy * 36;
  const ex = x2 - ux * 40;
  const ey = y2 - uy * 40;
  const t = curved ? 0.36 : 0.5;
  const q = (a, b, c) => (1 - t) * (1 - t) * a + 2 * (1 - t) * t * b + t * t * c;
  return { d: `M${sx} ${sy}Q${mx} ${my} ${ex} ${ey}`, lx: q(sx, mx, ex), ly: q(sy, my, ey) };
}

export const MAX_PEOPLE = 6;

/** Add a friend with the next free colour. */
export function addPerson(people, name, id) {
  const used = new Set(people.map((p) => p.color));
  const color = PERSON_COLORS.find((c) => !used.has(c)) ?? PERSON_COLORS[people.length % 6];
  return [...people, { id, name, color }];
}

/** "1,850.50" or "1850.5" → 185050 paise. Anything not a positive amount up to ₹2,00,000 → 0. */
export function parseRupees(input) {
  try {
    const paise = toPaise(String(input));
    return paise > 0 && paise <= 20000000 ? paise : 0;
  } catch {
    return 0;
  }
}

/** Pick an emoji for an expense from its description. */
export function emojiFor(desc) {
  const d = desc.toLowerCase();
  if (/petrol|fuel|cab|taxi|uber|ola/.test(d)) return '⛽';
  if (/food|dinner|lunch|break|fish|sea|shack|chai|pizza|drink|beer|bar/.test(d)) return '🍽️';
  if (/hotel|villa|stay|room|rent|airbnb/.test(d)) return '🏡';
  if (/scooter|bike|car/.test(d)) return '🛵';
  if (/ticket|movie|fort|entry/.test(d)) return '🎟️';
  return '🧾';
}

/** The preset bills with random amounts (with paise) and random payers. */
export function randomExpenses(people, nextId, random = Math.random) {
  return PRESET_EXPENSES.map(([emoji, desc]) => ({
    id: nextId(),
    emoji,
    desc,
    amountPaise: Math.round(300 + random() * 9000) * 100 + Math.round(random() * 99),
    paidBy: people[Math.floor(random() * people.length)].id,
  }));
}
