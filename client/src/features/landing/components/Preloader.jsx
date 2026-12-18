import { useEffect, useRef, useState } from 'react';
import { prefersReducedMotion } from '../lib/motion.js';

// Shown once per browser tab, so moving back to the homepage from the app is instant.
const SEEN_KEY = 'splitzy-preloader-seen';

function shouldShow() {
  try {
    return !prefersReducedMotion() && !sessionStorage.getItem(SEEN_KEY);
  } catch {
    return !prefersReducedMotion();
  }
}

/**
 * Opening curtain from the prototype: a spinning ₹ coin counts to 100%, then the two dark
 * halves slide apart (about 1.2s). Skipped with reduced motion and on later visits in a tab.
 */
export default function Preloader() {
  const [show] = useState(shouldShow);
  const [pct, setPct] = useState(0);
  const [go, setGo] = useState(false);
  const [gone, setGone] = useState(false);
  const timer = useRef(0);

  useEffect(() => {
    if (!show) return undefined;
    try {
      sessionStorage.setItem(SEEN_KEY, '1');
    } catch {
      /* private mode: fine */
    }
    const t0 = performance.now();
    let raf = requestAnimationFrame(function tick(now) {
      const k = Math.min(1, (now - t0) / 1200);
      setPct(Math.round(k * k * (3 - 2 * k) * 100));
      if (k < 1) raf = requestAnimationFrame(tick);
      else {
        setGo(true);
        timer.current = setTimeout(() => setGone(true), 1200);
      }
    });
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(timer.current);
    };
  }, [show]);

  if (!show || gone) return null;
  return (
    <div id="fx-pre" className={go ? 'go' : undefined} aria-hidden="true">
      <i />
      <i />
      <div className="c">
        <div className="fx-coin">₹</div>
        <b>{pct}%</b>
      </div>
    </div>
  );
}
