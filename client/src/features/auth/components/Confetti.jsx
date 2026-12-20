import { useEffect, useRef } from 'react';

const COLORS = ['#2557d6', '#5eead4', '#14b8a6', '#7ca2ff', '#fbbf24', '#f4c552'];

/**
 * A short burst of confetti. `origin()` may return { x, y } in window pixels; by default it
 * comes from the right-hand side of the screen. Nothing with reduced motion.
 */
export default function Confetti({ fire, origin }) {
  const ref = useRef(null);
  useEffect(() => {
    if (!fire || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined;
    const cv = ref.current;
    const g = cv.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = window.innerWidth * dpr;
    cv.height = window.innerHeight * dpr;
    g.scale(dpr, dpr);
    const from = origin?.();
    const cx = from?.x ?? window.innerWidth * 0.7;
    const cy = from?.y ?? window.innerHeight * 0.45;
    const bits = Array.from({ length: 140 }, (_, i) => {
      const a = Math.random() * Math.PI * 2;
      const v = 4 + Math.random() * 9;
      return {
        x: cx,
        y: cy,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v - 6,
        r: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 0.4,
        w: 6 + Math.random() * 6,
        h: 8 + Math.random() * 8,
        c: COLORS[i % COLORS.length],
      };
    });
    let frame;
    const start = performance.now();
    const tick = (now) => {
      const t = now - start;
      g.clearRect(0, 0, cv.width, cv.height);
      bits.forEach((b) => {
        b.vy += 0.28;
        b.vx *= 0.985;
        b.x += b.vx;
        b.y += b.vy;
        b.r += b.vr;
        g.save();
        g.globalAlpha = Math.max(0, 1 - t / 2200);
        g.translate(b.x, b.y);
        g.rotate(b.r);
        g.fillStyle = b.c;
        g.fillRect(-b.w / 2, -b.h / 2, b.w, b.h * Math.abs(Math.cos(b.r * 2)));
        g.restore();
      });
      if (t < 2300) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [fire]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-50 h-full w-full"
    />
  );
}
