/** Round steps for the side of a chart, from 0 to just above `max`: [0, 1000000, 2000000]. */
export function ticksFor(max, count = 3) {
  const rough = Math.max(max, 1) / count;
  const ten = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].map((k) => k * ten).find((s) => s >= rough);
  return Array.from({ length: Math.max(1, Math.ceil(max / step)) + 1 }, (_, i) => i * step);
}

/** ₹500, ₹12k, ₹1.5L: short amounts for the side of a chart. */
export function shortRupees(paise) {
  const r = paise / 100;
  const cut = (n) => String(Math.round(n * 10) / 10);
  if (r >= 1e7) return `₹${cut(r / 1e7)}Cr`;
  if (r >= 1e5) return `₹${cut(r / 1e5)}L`;
  if (r >= 1e3) return `₹${cut(r / 1e3)}k`;
  return `₹${cut(r)}`;
}

/** [3, 0, 2] → [3, 3, 5] */
export const runningTotal = (list) => {
  let sum = 0;
  return list.map((n) => (sum += n));
};

/** Write every nth label under a chart, so that `count` labels of `size` letters fit in `width`. */
export function labelStep(count, size, width) {
  const fits = Math.max(1, Math.floor(width / (size * 7.5 + 12)));
  const step = Math.ceil(count / fits);
  return size <= 2 && step > 1 ? Math.max(7, step) : step; // days of a month go week by week
}
