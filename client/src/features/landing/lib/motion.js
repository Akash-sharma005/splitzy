import { useEffect, useState } from 'react';

/** True when the visitor asked their OS for less motion. Checked live, so it is safe in SSR/tests. */
export function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  );
}

/** Becomes true once the element has scrolled into view (and stays true). */
export function useSeenOnce(ref, threshold = 0.35) {
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || seen) return undefined;
    if (!('IntersectionObserver' in window)) {
      setSeen(true);
      return undefined;
    }
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setSeen(true);
          io.disconnect();
        }
      },
      { threshold },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [ref, seen, threshold]);
  return seen;
}

/** 0 → 1 as a tall section scrolls past a pinned (sticky) viewport. */
/** True while the element is on screen (with a small margin). Used to pause the 3D scenes. */
export function useOnScreen(ref, margin = '120px') {
  const [on, setOn] = useState(true);
  useEffect(() => {
    const el = ref.current;
    if (!el || !('IntersectionObserver' in window)) return undefined;
    const io = new IntersectionObserver(([e]) => setOn(e.isIntersecting), {
      rootMargin: margin,
    });
    io.observe(el);
    return () => io.disconnect();
  }, [ref, margin]);
  return on;
}

export function useScrollProgress(ref, enabled) {
  const [p, setP] = useState(0);
  useEffect(() => {
    if (!enabled) return undefined;
    let raf = 0;
    const read = () => {
      raf = 0;
      const el = ref.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const run = r.height - window.innerHeight;
      setP(run > 0 ? Math.min(1, Math.max(0, -r.top / run)) : 0);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(read);
    };
    read();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [ref, enabled]);
  return p;
}

/** A spray of spinning ₹ coins from a screen point (skipped when motion is reduced). */
export function coinBurst(x, y, count = 24) {
  if (prefersReducedMotion() || typeof document === 'undefined') return;
  for (let i = 0; i < count; i++) {
    const coin = document.createElement('i');
    coin.className = 'y-burst';
    coin.textContent = '₹';
    coin.setAttribute('aria-hidden', 'true');
    coin.style.left = `${x - 17}px`;
    coin.style.top = `${y - 17}px`;
    document.body.appendChild(coin);
    const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.4;
    const v = 220 + Math.random() * 320;
    const dx = Math.cos(a) * v;
    const dy = Math.sin(a) * v;
    const anim = coin.animate(
      [
        { transform: 'translate(0,0) scale(.4) rotateY(0)', opacity: 1 },
        {
          transform: `translate(${dx * 0.6}px,${dy * 0.6}px) scale(1) rotateY(360deg)`,
          opacity: 1,
          offset: 0.45,
        },
        { transform: `translate(${dx}px,${dy + 520}px) scale(.8) rotateY(900deg)`, opacity: 0 },
      ],
      { duration: 1300 + Math.random() * 700, easing: 'cubic-bezier(.2,.6,.4,1)' },
    );
    anim.onfinish = () => coin.remove();
  }
}

/** coinBurst from the top-centre of a clicked element. */
export function burstFrom(el, count) {
  const r = el.getBoundingClientRect();
  coinBurst(r.left + r.width / 2, r.top, count);
}
