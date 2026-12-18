// Shared 3D building blocks for the homepage (textures drawn on canvas, coins, rounded rects).
// Plain three.js so the R3F scenes stay short. Everything here is client-only.
import * as THREE from 'three';

export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const easeOut = (t) => 1 - Math.pow(1 - t, 3);
export const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const segment = (p, a, b) => clamp((p - a) / (b - a), 0, 1);

const FONT = {
  h: "'Fraunces Variable', Fraunces, Georgia, serif",
  m: "'JetBrains Mono', ui-monospace, monospace",
  b: "'Plus Jakarta Sans', system-ui, sans-serif",
};
const font = (g, weight, size, fam = 'b') => (g.font = `${weight} ${size}px ${FONT[fam]}`);

/** A texture drawn with a 2D canvas. texture.redraw(arg) draws it again (e.g. once fonts load). */
export function canvasTexture(w, h, draw, { srgb = true } = {}) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  draw(g, w, h, 0);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = 8;
  t.redraw = (arg) => {
    g.save();
    g.clearRect(0, 0, w, h);
    draw(g, w, h, arg);
    g.restore();
    t.needsUpdate = true;
  };
  return t;
}

function roundedShape(w, h, r) {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

/** Flat rounded rectangle with 0..1 UVs (for the phone screen and glass). */
export function roundedRectGeometry(w, h, r) {
  const g = new THREE.ShapeGeometry(roundedShape(w, h, r), 12);
  const p = g.attributes.position;
  const uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5);
  return g;
}

/** Soft round glow sprite texture. */
export function glowTexture() {
  return canvasTexture(128, 128, (g) => {
    const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, 'rgba(255,255,255,1)');
    r.addColorStop(0.25, 'rgba(255,255,255,.35)');
    r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r;
    g.fillRect(0, 0, 128, 128);
  });
}

/* ---------- coins: embossed ₹, reeded edge, metal ---------- */

function drawRupee(g, ox, oy, lw, style) {
  g.save();
  g.translate(ox, oy);
  g.lineWidth = lw;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.strokeStyle = style;
  g.beginPath();
  g.moveTo(-82, -112);
  g.lineTo(92, -112);
  g.moveTo(-82, -56);
  g.lineTo(92, -56);
  g.moveTo(-82, -112);
  g.lineTo(-10, -112);
  g.bezierCurveTo(78, -112, 78, 12, -10, 12);
  g.lineTo(-78, 12);
  g.lineTo(62, 128);
  g.stroke();
  g.restore();
}

function drawRim(g, color, wide) {
  g.strokeStyle = color;
  g.lineWidth = wide;
  g.beginPath();
  g.arc(256, 256, 228, 0, 7);
  g.stroke();
}

function drawDots(g, color) {
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    g.fillStyle = color;
    g.beginPath();
    g.arc(256 + Math.cos(a) * 188, 256 + Math.sin(a) * 188, 3, 0, 7);
    g.fill();
  }
}

/** Materials for a gold or blue coin: [edge, face, face]. Make once per scene and share. */
export function coinMaterials(kind) {
  const gold = kind === 'gold';
  const C = gold
    ? ['#fff4cc', '#f4c552', '#c4851d', '#7a4a0a']
    : ['#e6edff', '#6a92f5', '#2557D6', '#122a72'];
  const face = canvasTexture(512, 512, (g, w) => {
    const r = g.createRadialGradient(180, 160, 10, 256, 256, 300);
    C.forEach((c, i) => r.addColorStop([0, 0.45, 0.8, 1][i], c));
    g.fillStyle = r;
    g.fillRect(0, 0, w, w);
    drawRim(g, 'rgba(255,255,255,.45)', 12);
    g.strokeStyle = 'rgba(0,0,0,.2)';
    g.lineWidth = 4;
    g.beginPath();
    g.arc(256, 256, 204, 0, 7);
    g.stroke();
    drawDots(g, 'rgba(0,0,0,.16)');
    drawRupee(g, 264, 268, 36, 'rgba(0,0,0,.3)');
    drawRupee(g, 256, 258, 34, gold ? '#fff2c2' : '#eef3ff');
  });
  const bump = canvasTexture(
    512,
    512,
    (g, w) => {
      g.fillStyle = '#000';
      g.fillRect(0, 0, w, w);
      g.filter = 'blur(3px)';
      drawRim(g, '#fff', 14);
      g.lineWidth = 4;
      g.beginPath();
      g.arc(256, 256, 204, 0, 7);
      g.stroke();
      drawDots(g, '#fff');
      drawRupee(g, 256, 258, 34, '#fff');
    },
    { srgb: false },
  );
  const edge = canvasTexture(
    1024,
    8,
    (g, w, h) => {
      g.fillStyle = '#000';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#fff';
      for (let x = 0; x < w; x += 8) g.fillRect(x, 0, 4, h);
    },
    { srgb: false },
  );
  [face, bump].forEach((t) => {
    t.center.set(0.5, 0.5);
    t.rotation = Math.PI / 2;
  });
  const side = new THREE.MeshStandardMaterial({
    color: gold ? 0xd9a23a : 0x2c5fe0,
    metalness: 1,
    roughness: 0.3,
    bumpMap: edge,
    bumpScale: 0.04,
    envMapIntensity: 1.3,
  });
  const top = new THREE.MeshStandardMaterial({
    map: face,
    metalness: 0.92,
    roughness: 0.26,
    bumpMap: bump,
    bumpScale: 0.035,
    envMapIntensity: 1.25,
  });
  return {
    list: [side, top, top],
    textures: [face, bump, edge],
    redraw: () => [face, bump].forEach((t) => t.redraw()),
  };
}

const coinGeometry = new THREE.CylinderGeometry(1, 1, 0.15, 96, 1);

/** One coin (a Group so it can spin on any axis). group.userData.mesh is the raycast target. */
export function makeCoin(materials) {
  const o = new THREE.Group();
  const m = new THREE.Mesh(coinGeometry, materials.list);
  m.rotation.x = Math.PI / 2;
  o.add(m);
  o.userData.mesh = m;
  return o;
}

/* ---------- live phone screen ---------- */

function rr(g, x, y, w, h, r, fill, stroke) {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  if (fill) {
    g.fillStyle = fill;
    g.fill();
  }
  if (stroke) {
    g.strokeStyle = stroke;
    g.lineWidth = 2;
    g.stroke();
  }
}

const RECENT = [
  ['🛵', 'Scooter rent', 'Rahul paid', '₹2,400', '#EBF1FC'],
  ['🍤', 'Baga dinner', 'Akash paid', '₹3,600', '#FEF3C7'],
  ['🏰', 'Fort Aguada', 'Priya paid', '₹800', '#E6F7F5'],
  ['☕', 'Chai & poha', 'Akash paid', '₹240', '#F1F4F9'],
];
const PUSHES = [
  ['Priya paid ₹1,200', 'UPI · Confirmed just now', '#0F766E', '✓'],
  ['Rahul tapped “I’ve paid”', 'Waiting for your confirm', '#B45309', '₹'],
  ['Goa budget at 80%', '₹4,800 left for the trip', '#2557D6', '!'],
];

/** The Splitzy app screen on the hero phone; redraw(ms) animates it. */
export function phoneScreenTexture() {
  return canvasTexture(600, 1290, (g, w, h, ms) => {
    const t = (ms || 0) / 1000;
    g.fillStyle = '#FBF9F5';
    g.fillRect(0, 0, w, h);
    g.textBaseline = 'middle';
    g.fillStyle = '#161C26';
    font(g, 600, 26);
    g.fillText('9:41', 52, 58);
    rr(g, w - 118, 46, 48, 24, 7, null, '#161C26');
    rr(g, w - 114, 50, 34, 16, 4, '#161C26');

    rr(g, 40, 120, 200, 54, 27, '#EBF1FC');
    g.fillStyle = '#16368A';
    font(g, 600, 24);
    g.fillText('✈  Goa Trip', 66, 148);
    ['#2557D6', '#0F766E', '#B45309', '#7c3aed'].forEach((c, i) => {
      g.fillStyle = c;
      g.beginPath();
      g.arc(w - 170 + i * 34, 147, 24, 0, 7);
      g.fill();
      g.strokeStyle = '#FBF9F5';
      g.lineWidth = 4;
      g.stroke();
      g.fillStyle = '#fff';
      font(g, 700, 18);
      g.textAlign = 'center';
      g.fillText('APRK'[i], w - 170 + i * 34, 148);
      g.textAlign = 'left';
    });

    // balance card counts up to ₹3,600
    const k = easeOut(clamp((t - 1.2) / 1.8, 0, 1));
    const owed = Math.round(lerp(0, 3600, k));
    const gr = g.createLinearGradient(40, 210, w - 40, 470);
    gr.addColorStop(0, '#2557D6');
    gr.addColorStop(1, '#16368A');
    rr(g, 40, 210, w - 80, 260, 36, gr);
    g.fillStyle = 'rgba(255,255,255,.12)';
    g.beginPath();
    g.arc(w - 70, 230, 140, 0, 7);
    g.fill();
    g.fillStyle = '#cdd9ff';
    font(g, 500, 24);
    g.fillText('You are owed', 80, 262);
    g.fillStyle = '#fff';
    font(g, 600, 86, 'h');
    g.fillText(`₹${owed.toLocaleString('en-IN')}`, 76, 350);
    rr(g, 80, 400, 170, 44, 22, 'rgba(94,234,212,.22)');
    g.fillStyle = '#5EEAD4';
    font(g, 600, 20);
    g.fillText('▲ 3 friends', 100, 423);
    rr(g, w - 250, 396, 170, 52, 26, '#fff');
    g.fillStyle = '#2557D6';
    font(g, 700, 22);
    g.fillText('Settle up', w - 218, 423);

    // budget bar fills to 80%
    rr(g, 40, 500, w - 80, 150, 30, '#fff', '#E2E6EE');
    g.fillStyle = '#5C667A';
    font(g, 500, 22);
    g.fillText('Trip budget', 76, 545);
    g.fillStyle = '#161C26';
    font(g, 500, 26, 'm');
    g.fillText('₹19,200 / ₹24,000', 76, 590);
    const bk = easeOut(clamp((t - 1.6) / 2, 0, 1)) * 0.8;
    rr(g, 76, 618, w - 152, 14, 7, '#F1F4F9');
    rr(g, 76, 618, Math.max(14, (w - 152) * bk), 14, 7, bk > 0.79 ? '#B45309' : '#FBBF24');
    rr(g, w - 168, 524, 92, 40, 20, '#FEF3C7');
    g.fillStyle = '#B45309';
    font(g, 700, 20);
    g.fillText(`${Math.round(bk * 100)}%`, w - 148, 545);

    // recent expenses slide in
    g.fillStyle = '#161C26';
    font(g, 600, 30, 'h');
    g.fillText('Recent', 44, 712);
    RECENT.forEach((r, i) => {
      const y = 750 + i * 118;
      const a = clamp((t - 0.6 - i * 0.18) / 0.6, 0, 1);
      const dx = (1 - easeOut(a)) * 60;
      g.globalAlpha = a;
      rr(g, 40 + dx, y, w - 80, 100, 24, '#fff', '#E2E6EE');
      rr(g, 62 + dx, y + 18, 64, 64, 18, r[4]);
      font(g, 400, 30);
      g.fillText(r[0], 76 + dx, y + 52);
      g.fillStyle = '#161C26';
      font(g, 600, 24);
      g.fillText(r[1], 146 + dx, y + 38);
      g.fillStyle = '#5C667A';
      font(g, 400, 20);
      g.fillText(r[2], 146 + dx, y + 70);
      g.fillStyle = '#161C26';
      font(g, 500, 24, 'm');
      g.textAlign = 'right';
      g.fillText(r[3], w - 66 + dx, y + 52);
      g.textAlign = 'left';
      g.globalAlpha = 1;
    });

    // tab bar
    rr(g, 40, h - 120, w - 80, 84, 42, '#141B29');
    ['⌂', '◎', '＋', '☰'].forEach((c, i) => {
      const x = 40 + ((w - 80) / 4) * (i + 0.5);
      if (i === 2) {
        g.fillStyle = '#2557D6';
        g.beginPath();
        g.arc(x, h - 78, 30, 0, 7);
        g.fill();
      }
      g.fillStyle = i === 0 || i === 2 ? '#fff' : '#8A96AD';
      font(g, 600, 30);
      g.textAlign = 'center';
      g.fillText(c, x, h - 76);
      g.textAlign = 'left';
    });

    // push notification drops in every 6s
    const cyc = (t - 2.6) % 6;
    const na =
      cyc < 0
        ? 0
        : cyc < 0.5
          ? easeOut(cyc / 0.5)
          : cyc < 3.6
            ? 1
            : cyc < 4.1
              ? 1 - easeOut((cyc - 3.6) / 0.5)
              : 0;
    if (na > 0) {
      const m = PUSHES[Math.floor(Math.max(0, t - 2.6) / 6) % 3];
      const y = lerp(-140, 24, na);
      g.shadowColor = 'rgba(0,0,0,.25)';
      g.shadowBlur = 30;
      g.shadowOffsetY = 10;
      rr(g, 28, y, w - 56, 112, 30, 'rgba(22,28,38,.94)');
      g.shadowColor = 'transparent';
      g.fillStyle = m[2];
      g.beginPath();
      g.arc(88, y + 56, 30, 0, 7);
      g.fill();
      g.fillStyle = '#fff';
      font(g, 700, 28);
      g.textAlign = 'center';
      g.fillText(m[3], 88, y + 58);
      g.textAlign = 'left';
      g.fillStyle = '#fff';
      font(g, 600, 25);
      g.fillText(m[0], 136, y + 42);
      g.fillStyle = '#B8C2D4';
      font(g, 400, 20);
      g.fillText(m[1], 136, y + 76);
    }
  });
}

/* ---------- Toit Brewpub receipt ---------- */

export function receiptTexture() {
  return canvasTexture(660, 1040, (g, w, h) => {
    g.fillStyle = '#fffdf8';
    g.beginPath();
    g.moveTo(0, 18);
    for (let x = 0; x <= w; x += 22) g.lineTo(x, (x / 22) % 2 ? 0 : 18);
    for (let x = w; x >= 0; x -= 22) g.lineTo(x, h - ((x / 22) % 2 ? 0 : 18));
    g.closePath();
    g.fill();
    const line = (text, y, size, weight, align = 'left', fam = 'm', color = '#161C26') => {
      font(g, weight, size, fam);
      g.fillStyle = color;
      g.textAlign = align;
      g.fillText(text, align === 'center' ? w / 2 : align === 'right' ? w - 50 : 50, y);
    };
    line('TOIT BREWPUB', 110, 46, 700, 'center', 'h');
    line('100 Ft Rd · Indiranagar · Bengaluru', 150, 20, 500, 'center', 'm', '#5C667A');
    g.setLineDash([8, 8]);
    g.strokeStyle = '#B8C2D4';
    g.lineWidth = 2;
    [185, 640, 770].forEach((y) => {
      g.beginPath();
      g.moveTo(40, y);
      g.lineTo(w - 40, y);
      g.stroke();
    });
    g.setLineDash([]);
    [
      ['2 × Toit Tintin', '₹980'],
      ['1 × Basmati Blonde', '₹450'],
      ['Wood-fired pizza', '₹720'],
      ['Peri-peri fries', '₹380'],
      ['Paneer tikka', '₹540'],
      ['Mocktails × 2', '₹360'],
    ].forEach(([item, price], i) => {
      line(item, 240 + i * 58, 24, 500);
      line(price, 240 + i * 58, 24, 500, 'right');
    });
    line('Taxes & service', 700, 22, 500, 'left', 'm', '#5C667A');
    line('₹170', 700, 22, 500, 'right', 'm', '#5C667A');
    line('TOTAL', 830, 34, 700);
    line('₹3,600.00', 830, 34, 700, 'right', 'm', '#2557D6');
    line('Paid by Akash · UPI', 880, 20, 500, 'center', 'm', '#5C667A');
    for (let i = 0; i < 46; i++) {
      g.fillStyle = '#161C26';
      g.fillRect(120 + i * 9.5, 920, ((i * 7) % 3) + 2, 60);
    }
  });
}

/** Redraw canvas textures once the web fonts are ready (first draw may use fallbacks). */
export function redrawWhenFontsReady(fn) {
  if (document.fonts?.ready) document.fonts.ready.then(fn);
}
