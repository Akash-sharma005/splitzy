import { useEffect, useRef, useState } from 'react';
import { prefersReducedMotion, useSeenOnce } from '../lib/motion.js';
import { splitCount } from '../lib/countUp.js';

/**
 * Shows text like "4 split modes", counting the number up from 0 the first time it is seen.
 * Screen readers always get the final text.
 */
export default function CountUp({ text, ms = 1100 }) {
  const ref = useRef(null);
  const seen = useSeenOnce(ref, 0.6);
  const parts = splitCount(text);
  const target = parts?.value;
  const [n, setN] = useState(() => (target !== undefined && !prefersReducedMotion() ? 0 : target));

  useEffect(() => {
    if (target === undefined || !seen || prefersReducedMotion()) return undefined;
    const start = performance.now();
    let raf = requestAnimationFrame(function tick(now) {
      const k = Math.min(1, (now - start) / ms);
      setN(Math.round(target * (1 - (1 - k) ** 3)));
      if (k < 1) raf = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(raf);
  }, [seen, target, ms]);

  if (!parts) return text;
  return (
    <span ref={ref}>
      <span aria-hidden="true">
        {parts.before}
        {n}
        {parts.after}
      </span>
      <span className="sr-only">{text}</span>
    </span>
  );
}
