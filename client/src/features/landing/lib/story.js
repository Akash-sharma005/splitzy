export const BILL = 360000; // Toit Brewpub, ₹3,600, paid by Akash
export const SHARE = BILL / 3; // ₹1,200 each
export const OWED = BILL - SHARE; // Priya + Rahul owe Akash ₹2,400

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const seg = (p, a, b) => clamp01((p - a) / (b - a));

/**
 * Where the "Watch a bill split itself" story is at scroll progress p (0..1).
 * Shared by the flat and the 3D versions so the text and the scene always agree.
 *  - step: which of the 4 steps is highlighted
 *  - owedPaise: what Priya and Rahul still owe Akash. ₹2,400 (their 2 × ₹1,200 shares; Akash's
 *    own ₹1,200 was never owed). It only drops when Akash confirms a payment (step 4), never when
 *    the bill is split or a payment is just sent. Always integer paise.
 *  - paid: [Akash settled, Priya paid, Rahul paid]
 *  - done: show the "Settled ✓" stamp
 */
export function storyState(p) {
  const q = clamp01(p);
  const step = q < 0.16 ? 0 : q < 0.44 ? 1 : q < 0.86 ? 2 : 3;
  const pay = seg(q, 0.64, 0.86);
  const confirmed = (q > 0.88 ? 1 : 0) + (q > 0.92 ? 1 : 0); // Akash confirms Priya, then Rahul
  return {
    step,
    owedPaise: OWED - confirmed * SHARE,
    paid: [q > 0.92, pay > 0.45, pay > 0.9],
    done: q > 0.93,
  };
}
