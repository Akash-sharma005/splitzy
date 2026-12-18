// Desktop-only pointer effects, as in the final prototype: a blue dot cursor with a trailing
// ring (it grows and shows a label over some elements), a ₹ trail, magnetic buttons, and 3D
// card tilt with glare. Attached to the landing root and fully removed on cleanup.

const TILT = '#fx-feat article, #stories article, #fx-jr article, #fx-calc, .fx-prev';
const MAGNET = 'a.rounded-full, button.rounded-full, .x-btn, .y-btn';
// [selector, label shown inside the big ring]
const LABELS = [
  ['#fx-hero a[href="#x-story"]', 'Play'],
  ['#fx-chev > div', 'View'],
  ['#use-cases button[aria-pressed]', 'View'],
  ['#fx-feat article', 'Open'],
  ['#fx-jr article', 'Read'],
  ['#stories article', 'Drag'],
  ['#fx-calc button.rounded-full.bg-light-primary', 'Pay'],
];

/** True on a mouse or trackpad device (not touch). */
export function hasFinePointer() {
  return !!window.matchMedia?.('(hover: hover) and (pointer: fine)').matches;
}

/** Attach the cursor, trail, magnet and tilt effects inside `root`. Returns a cleanup function. */
export function attachPointerEffects(root) {
  const off = [];
  const on = (el, type, fn, opts) => {
    el.addEventListener(type, fn, opts);
    off.push(() => el.removeEventListener(type, fn, opts));
  };

  // ── cursor: dot + ring + ₹ trail canvas ──
  const dot = document.createElement('div');
  dot.id = 'fx-cur';
  const ring = document.createElement('div');
  ring.id = 'fx-ring';
  const cv = document.createElement('canvas');
  cv.id = 'fx-trail';
  [cv, dot, ring].forEach((el) => {
    el.setAttribute('aria-hidden', 'true');
    document.body.appendChild(el);
  });
  document.body.classList.add('fx-cz');
  const ctx = cv.getContext('2d');
  const fit = () => {
    const d = window.devicePixelRatio || 1;
    cv.width = innerWidth * d;
    cv.height = innerHeight * d;
    ctx?.setTransform(d, 0, 0, d, 0, 0);
  };
  fit();
  on(window, 'resize', fit);

  let mx = -100;
  let my = -100;
  let rx = mx;
  let ry = my;
  let lx = 0;
  let ly = 0;
  const parts = [];
  on(window, 'pointermove', (e) => {
    mx = e.clientX;
    my = e.clientY;
    if (Math.hypot(mx - lx, my - ly) > 20 && parts.length < 60) {
      parts.push({
        x: mx,
        y: my,
        vx: (Math.random() - 0.5) * 1.2,
        vy: -0.6 - Math.random(),
        l: 1,
        s: 11 + Math.random() * 7,
      });
    }
    lx = mx;
    ly = my;
    const t = e.target.closest?.('[data-fxc]');
    ring.classList.toggle('big', !!t);
    ring.textContent = t ? t.dataset.fxc : '';
  });
  // Hide both when the pointer leaves the window.
  on(document, 'pointerleave', () => {
    mx = my = -100;
  });

  let raf = requestAnimationFrame(function loop() {
    rx += (mx - rx) * 0.16;
    ry += (my - ry) * 0.16;
    dot.style.transform = `translate(${mx}px, ${my}px)`;
    ring.style.transform = `translate(${rx}px, ${ry}px) translate(-50%, -50%)`;
    if (ctx) {
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i];
        p.x += p.vx;
        p.y += p.vy;
        p.l -= 0.022;
        if (p.l <= 0) {
          parts.splice(i, 1);
          continue;
        }
        ctx.globalAlpha = p.l;
        ctx.fillStyle = '#e0a526';
        ctx.font = `700 ${p.s}px 'Fraunces Variable', serif`;
        ctx.fillText('₹', p.x, p.y);
      }
      ctx.globalAlpha = 1;
    }
    raf = requestAnimationFrame(loop);
  });

  // ── labels ──
  const labelled = [];
  LABELS.forEach(([sel, label]) =>
    root.querySelectorAll(sel).forEach((el) => {
      el.dataset.fxc = label;
      labelled.push(el);
    }),
  );

  // ── magnetic buttons (delegated, so buttons that re-render still work) ──
  let mag = null;
  const resetMag = () => {
    if (mag) mag.style.transform = '';
    mag = null;
  };
  on(root, 'pointermove', (e) => {
    const b = e.target.closest?.(MAGNET);
    if (b !== mag) resetMag();
    if (!b || b.disabled) return;
    mag = b;
    const q = b.getBoundingClientRect();
    b.style.transform = `translate(${((e.clientX - q.left - q.width / 2) * 0.22).toFixed(1)}px, ${((e.clientY - q.top - q.height / 2) * 0.32).toFixed(1)}px)`;
  });

  // ── 3D tilt with glare ──
  let tilt = null;
  const resetTilt = () => {
    if (tilt) tilt.style.transform = '';
    tilt = null;
  };
  const tilted = [...root.querySelectorAll(TILT)];
  tilted.forEach((el) => {
    el.classList.add('fx-tilt');
    const g = document.createElement('i');
    g.className = 'fx-glare';
    g.setAttribute('aria-hidden', 'true');
    el.appendChild(g);
  });
  on(root, 'pointermove', (e) => {
    const el = e.target.closest?.(TILT);
    if (el !== tilt) resetTilt();
    if (!el || !el.classList.contains('fx-tilt') || el.dataset.rv === 'out') return;
    tilt = el;
    const k = el.id === 'fx-calc' ? 3 : 8;
    const q = el.getBoundingClientRect();
    const x = (e.clientX - q.left) / q.width;
    const y = (e.clientY - q.top) / q.height;
    el.style.transitionDelay = '0s';
    el.style.transform = `perspective(1000px) rotateX(${((0.5 - y) * k).toFixed(2)}deg) rotateY(${((x - 0.5) * k * 1.2).toFixed(2)}deg) translateZ(10px)`;
    el.style.setProperty('--gx', `${(x * 100).toFixed(1)}%`);
    el.style.setProperty('--gy', `${(y * 100).toFixed(1)}%`);
  });
  on(root, 'pointerleave', () => {
    resetTilt();
    resetMag();
  });

  return () => {
    cancelAnimationFrame(raf);
    off.forEach((f) => f());
    resetTilt();
    resetMag();
    tilted.forEach((el) => {
      el.classList.remove('fx-tilt');
      el.querySelector(':scope > .fx-glare')?.remove();
    });
    labelled.forEach((el) => delete el.dataset.fxc);
    document.body.classList.remove('fx-cz');
    [cv, dot, ring].forEach((el) => el.remove());
  };
}
