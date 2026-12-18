import { useEffect, useRef } from 'react';
import Lenis from 'lenis';
import { prefersReducedMotion } from '../lib/motion.js';
import { attachPointerEffects, hasFinePointer } from '../lib/pointer.js';

// Elements that fade up as they enter the screen. data-rv is used (not a class) so React
// re-renders never wipe the state.
const REVEAL = [
  'main h2:not(#fx-hero h2)',
  '#fx-chev > div',
  '.fx-clip',
  '#fx-calc',
  '#fx-feat article',
  '#fx-stats > div',
  '#stories article',
  '#fx-jr article',
  '.y-play > .y-card',
  '.y-rent > .y-card',
  '.y-bento > .y-card',
  '.y-faq details',
  '.y-ctacard',
  '.fx-gw',
].join(',');

/**
 * Page-wide motion: smooth scrolling (Lenis), in-page anchor scrolling under the fixed nav,
 * the top scroll-progress bar, scroll reveals, and on desktop the tilt / magnet / cursor
 * effects. Does nothing when motion is reduced.
 */
export default function MotionLayer() {
  const bar = useRef(null);

  useEffect(() => {
    if (prefersReducedMotion()) return undefined;
    const root = document.querySelector('.landing-root');

    // Smooth scroll
    const lenis = new Lenis({ lerp: 0.09 });
    let raf = requestAnimationFrame(function loop(t) {
      lenis.raf(t);
      raf = requestAnimationFrame(loop);
    });

    // Anchor links (#how-it-works etc.) scroll smoothly and stop below the nav
    const onClick = (e) => {
      const a = e.target.closest?.('a[href^="#"]');
      if (!a || !root?.contains(a)) return;
      const hash = a.getAttribute('href');
      const target = hash === '#top' ? 0 : document.querySelector(hash);
      if (target === null) return;
      e.preventDefault();
      lenis.scrollTo(target, { offset: -80, duration: 1.4 });
    };
    document.addEventListener('click', onClick);

    // Progress bar
    const onScroll = ({ progress }) => {
      if (bar.current) bar.current.style.transform = `scaleX(${progress || 0})`;
    };
    lenis.on('scroll', onScroll);

    // Reveals
    const els = [...document.querySelectorAll(REVEAL)];
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((en) => {
          if (en.isIntersecting) {
            en.target.dataset.rv = 'in';
            io.unobserve(en.target);
          }
        }),
      { threshold: 0.12, rootMargin: '0px 0px -5% 0px' },
    );
    els.forEach((el) => {
      // Stagger siblings in a row a little.
      const i = [...el.parentElement.children].indexOf(el);
      el.style.setProperty('--rv-delay', `${(i % 6) * 0.08}s`);
      el.dataset.rv = 'out';
      io.observe(el);
    });

    // Tilt cards, magnetic buttons and the ₹ cursor (mouse and trackpad only)
    const detachPointer = root && hasFinePointer() ? attachPointerEffects(root) : null;

    return () => {
      detachPointer?.();
      cancelAnimationFrame(raf);
      document.removeEventListener('click', onClick);
      io.disconnect();
      els.forEach((el) => {
        delete el.dataset.rv;
      });
      lenis.destroy();
    };
  }, []);

  return <div id="fx-prog" ref={bar} aria-hidden="true" />;
}
