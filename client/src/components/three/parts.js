// Small building blocks shared by the page scenes.
import * as THREE from 'three';
import { mesh } from '../../features/dashboard/three/islands.js';
import { canvasTexture } from '../../features/landing/three/assets.js';

/** A block with soft corners and edges, centred. */
export function roundedBlock(w, h, d, r, material) {
  const bevel = Math.min(0.05, d / 3);
  const x = w / 2 - bevel;
  const y = h / 2 - bevel;
  const shape = new THREE.Shape();
  shape.moveTo(-x + r, -y);
  shape.lineTo(x - r, -y).quadraticCurveTo(x, -y, x, -y + r);
  shape.lineTo(x, y - r).quadraticCurveTo(x, y, x - r, y);
  shape.lineTo(-x + r, y).quadraticCurveTo(-x, y, -x, y - r);
  shape.lineTo(-x, -y + r).quadraticCurveTo(-x, -y, -x + r, -y);
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: d - bevel * 2,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 4,
    curveSegments: 10,
  });
  g.translate(0, 0, bevel - d / 2);
  return mesh(g, material);
}

export const smooth = (color, extra) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.7, ...extra });

/** A flat picture we draw ourselves. panel.redraw(arg) draws it again. */
export function panel(w, h, px, draw, geometry = new THREE.PlaneGeometry(w, h)) {
  const map = canvasTexture(px, Math.round((px * h) / w), (g, cw, ch, arg) =>
    draw(g, cw, ch, arg || undefined),
  );
  const m = new THREE.Mesh(
    geometry,
    new THREE.MeshBasicMaterial({ map, toneMapped: false, transparent: true }),
  );
  m.map = map;
  m.redraw = map.redraw;
  return m;
}

/** Writes `text` in the middle of a box, smaller if it is long, cut if it is very long. */
export function fitText(g, text, x, y, width, px, { weight = 600, font = 'h', min = 0.55 } = {}) {
  const family =
    font === 'h' ? '"Fraunces Variable", Georgia, serif' : '"Plus Jakarta Sans", sans-serif';
  const fits = (words, size) => {
    g.font = `${weight} ${size}px ${family}`;
    return g.measureText(words).width <= width;
  };
  let size = px;
  while (!fits(text, size) && size > px * min) size -= 2;
  let words = text;
  while (!fits(words, size) && words.length > 2) words = `${words.slice(0, -2).trimEnd()}…`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(words, x, y);
}

/** Only looks like a QR code. The real one is made when a friend pays you. */
export function drawCode(g, x0, y0, size, color) {
  const N = 15;
  const cell = size / N;
  const corner = (i, j) => (i < 5 && j < 5) || (i > N - 6 && j < 5) || (i < 5 && j > N - 6);
  g.fillStyle = color;
  for (let i = 0; i < N; i++) {
    for (let j = 0; j < N; j++) {
      if (!corner(i, j) && (i * 7 + j * 13 + i * j * 3) % 5 < 2) {
        g.fillRect(x0 + i * cell, y0 + j * cell, cell + 0.5, cell + 0.5);
      }
    }
  }
  [
    [0, 0],
    [N - 4, 0],
    [0, N - 4],
  ].forEach(([i, j]) => {
    g.lineWidth = cell * 0.8;
    g.strokeStyle = color;
    g.strokeRect(x0 + (i + 0.4) * cell, y0 + (j + 0.4) * cell, cell * 3.2, cell * 3.2);
    g.fillRect(x0 + (i + 1.4) * cell, y0 + (j + 1.4) * cell, cell * 1.2, cell * 1.2);
  });
}
