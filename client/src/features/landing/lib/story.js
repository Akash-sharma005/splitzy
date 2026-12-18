export const BILL = 360000; // Toit Brewpub, ₹3,600, paid by Akash

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const seg = (p, a, b) => clamp01((p - a) / (b - a));

/**
 * Where the "Watch a bill split itself" story is at scroll progress p (0..1).
 * Shared by the flat and the 3D versions so the text and the scene always agree.
 *  - step: which of the 4 steps is highlighted
 *  - owedPaise: open balance. ₹3,600 → ₹2,400 once split (Akash's own ₹1,200 is his) → ₹0 as
 *    Priya and Rahul pay. Always whole rupees in integer paise.
 *  - paid: [Akash settled, Priya paid, Rahul paid]
 *  - done: show the "Settled ✓" stamp
 */
export function storyState(p) {
  const q = clamp01(p);
  const step = q < 0.16 ? 0 : q < 0.44 ? 1 : q < 0.86 ? 2 : 3;
  const pay = seg(q, 0.64, 0.86);
  const rupees = q < 0.3 ? 3600 : q < 0.64 ? 3600 - 1200 * seg(q, 0.3, 0.44) : 2400 - 2400 * pay;
  return {
    step,
    owedPaise: Math.round(rupees) * 100,
    paid: [q > 0.86, pay > 0.45, pay > 0.9],
    done: q > 0.9,
  };
}
