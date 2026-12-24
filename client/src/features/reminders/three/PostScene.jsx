import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { SkyCanvas } from '../../../components/three/SkyCanvas.jsx';
import { useWorld } from '../../../components/three/useWorld.js';
import { fitText, panel, smooth } from '../../../components/three/parts.js';
import { box, mesh, tube } from '../../dashboard/three/islands.js';
import {
  clamp,
  easeInOut,
  easeOut,
  lerp,
  redrawWhenFontsReady,
} from '../../landing/three/assets.js';

const BOX_X = 0.9;
const SLOT = [BOX_X, 0.62, 0.86];
const REST = [-0.95, 0.5, 0.75];
const FLOWERS = ['#ff9d2e', '#ffc94a'];

/** A red letter box in a lilac garden. The letter to your friend flies in once it is `posted`. */
export default function PostScene({ name, amount, posted, narrow, ...canvas }) {
  return (
    <SkyCanvas reach={6} {...canvas}>
      <World {...{ name, amount, posted, narrow }} />
    </SkyCanvas>
  );
}

function drawLetter(g, w, h, { name = '', amount = '' } = {}) {
  g.fillStyle = '#fffaf0';
  g.beginPath();
  g.roundRect(0, 0, w, h, 34);
  g.fill();
  g.save();
  g.clip();
  // the striped edge of an air mail letter
  const edge = 26;
  for (let i = -2; i < w / 44 + 2; i++) {
    g.fillStyle = i % 2 ? '#2557d6' : '#e23b3b';
    for (const y of [0, h - edge]) {
      g.beginPath();
      g.moveTo(i * 44, y + edge);
      g.lineTo(i * 44 + 14, y);
      g.lineTo(i * 44 + 40, y);
      g.lineTo(i * 44 + 26, y + edge);
      g.fill();
    }
  }
  g.restore();
  // stamp
  g.fillStyle = '#7c5cd6';
  g.fillRect(w * 0.79, h * 0.15, w * 0.14, h * 0.25);
  g.fillStyle = '#fff';
  g.font = '700 74px "Plus Jakarta Sans", sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('₹', w * 0.86, h * 0.285);
  g.fillStyle = '#161c26';
  if (name) fitText(g, `To ${name}`, w * 0.41, h * 0.33, w * 0.66, 92);
  g.fillStyle = '#0f766e';
  if (amount) fitText(g, amount, w / 2, h * 0.66, w * 0.84, 150);
}

function build() {
  const root = new THREE.Group();
  const red = smooth('#e0332f', { roughness: 0.38 });
  const deep = smooth('#b9211f', { roughness: 0.45 });
  const black = smooth('#272b3a', { roughness: 0.5 });
  const cream = smooth('#fff6e4');

  const post = new THREE.Group();
  const dome = mesh(
    new THREE.SphereGeometry(0.86, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2),
    red,
    [0, 1.2, 0],
  );
  dome.scale.y = 0.42;
  post.add(
    tube(0.84, 0.88, 0.34, black, [0, -1.41, 0], 40),
    tube(0.74, 0.74, 2.3, red, [0, -0.1, 0], 40),
    tube(0.8, 0.8, 0.1, deep, [0, -1.1, 0], 40),
    tube(0.9, 0.9, 0.16, red, [0, 1.12, 0], 40),
    tube(0.8, 0.8, 0.08, deep, [0, 1, 0], 40),
    dome,
    mesh(new THREE.SphereGeometry(0.1, 16, 12), deep, [0, 1.6, 0]),
    // the slot under its little roof, and the plate with the times
    box(1, 0.13, 0.2, black, [0, 0.62, 0.68]),
    box(1.12, 0.08, 0.34, red, [0, 0.75, 0.72]),
    box(0.66, 0.6, 0.08, cream, [0, 0, 0.72]),
    ...[0.15, 0.02, -0.11].map((y, i) =>
      box([0.42, 0.46, 0.3][i], 0.05, 0.02, i ? smooth('#b8bccb') : red, [0, y, 0.77]),
    ),
  );
  post.position.x = BOX_X;

  // a marigold garland round the top
  for (let i = 0; i < 30; i++) {
    const a = (i / 30) * Math.PI * 2;
    post.add(
      mesh(new THREE.IcosahedronGeometry(0.095, 1), smooth(FLOWERS[i % 2], { roughness: 0.9 }), [
        Math.cos(a) * 0.93,
        1 - Math.abs(Math.sin(a * 3)) * 0.13,
        Math.sin(a) * 0.93,
      ]),
    );
  }

  const letter = new THREE.Group();
  const front = panel(1.7, 1.13, 900, drawLetter);
  front.position.z = 0.032;
  letter.add(box(1.68, 1.11, 0.05, cream), front);
  const wings = [-1, 1].map((side) => {
    const shape = new THREE.Shape();
    shape.moveTo(0, -0.16);
    shape.quadraticCurveTo(0.5, -0.24, 0.62, 0.34);
    shape.quadraticCurveTo(0.24, 0.32, 0, 0.18);
    const wing = new THREE.Group();
    const feather = mesh(
      new THREE.ShapeGeometry(shape, 16),
      smooth('#ffffff', { side: THREE.DoubleSide }),
    );
    feather.scale.x = side;
    wing.add(feather);
    wing.position.set(side * 0.82, 0.2, -0.02);
    wing.userData.side = side;
    letter.add(wing);
    return wing;
  });

  const ground = mesh(
    new THREE.CircleGeometry(30, 32),
    smooth('#b9a3ee', { roughness: 1 }),
    [0, -1.58, 0],
    [-Math.PI / 2, 0, 0],
  );
  ground.castShadow = false;
  const bush = (x, z, r, color) => {
    const g = new THREE.Group();
    [
      [0, 0.5, 0, 1],
      [-0.75, 0.32, 0.1, 0.72],
      [0.75, 0.34, 0.05, 0.76],
    ].forEach(([bx, by, bz, s]) =>
      g.add(
        mesh(new THREE.SphereGeometry(r * s, 24, 18), smooth(color, { roughness: 1 }), [
          bx * r,
          by * r,
          bz * r,
        ]),
      ),
    );
    g.position.set(x, -1.58, z);
    return g;
  };
  root.add(
    post,
    letter,
    ground,
    tube(1.5, 1.6, 0.12, smooth('#efe6ff'), [BOX_X, -1.54, 0], 48),
    bush(-2.3, -1.9, 0.95, '#8f74d8'),
    bush(2.9, -1.6, 0.8, '#9d84e2'),
    bush(0.2, -3.2, 1.1, '#a48ce6'),
  );
  // small flowers in the grass
  for (let i = 0; i < 16; i++) {
    const x = Math.sin(i * 12.9) * 3.1;
    const z = 1.2 + Math.cos(i * 7.3) * 0.9;
    if (Math.abs(x - BOX_X) < 1.6 && z < 1.5) continue;
    root.add(
      tube(0.015, 0.015, 0.2, smooth('#6f58b5'), [x, -1.48, z], 6),
      mesh(
        new THREE.IcosahedronGeometry(0.075, 1),
        smooth(['#ffffff', '#ffc94a', '#ff9d2e'][i % 3]),
        [x, -1.36, z],
      ),
    );
  }

  // little hearts that jump out once the letter is in
  const heart = new THREE.Shape();
  heart.moveTo(0, -0.14);
  heart.bezierCurveTo(-0.24, 0.04, -0.13, 0.2, 0, 0.08);
  heart.bezierCurveTo(0.13, 0.2, 0.24, 0.04, 0, -0.14);
  const hearts = Array.from({ length: 7 }, (_, i) => {
    const m = mesh(
      new THREE.ShapeGeometry(heart, 12),
      smooth(['#e0332f', '#ffc94a', '#ffffff'][i % 3], { side: THREE.DoubleSide }),
    );
    m.castShadow = false;
    root.add(m);
    return m;
  });
  return { root, post, letter, front, wings, hearts, maps: [front.map] };
}

function World({ name, amount, posted, narrow }) {
  const world = useWorld(build);
  const size = useThree((s) => s.size);
  const start = useRef(null);
  const flight = useRef(posted ? 1 : 0); // 0 beside the box, 1 inside it

  useEffect(() => {
    const draw = () => world.front.redraw({ name, amount });
    draw();
    redrawWhenFontsReady(draw);
  }, [world, name, amount]);

  useFrame((state, dt) => {
    start.current ??= state.clock.elapsedTime;
    const t = state.clock.elapsedTime - start.current;
    const step = Math.min(dt, 0.1);
    flight.current = clamp(flight.current + (posted ? step / 1.5 : -step), 0, 1);
    const f = flight.current;
    const { post, letter, wings, hearts } = world;
    const dist = Math.max(narrow ? 8 : 9, 8.7 * (size.height / size.width));
    state.camera.position.set(0, 0.9, dist);
    state.camera.lookAt(0, narrow ? -0.02 : 0.05, 0);

    // up in a curve, then turned flat into the slot
    const come = easeOut(clamp((t - 0.3) / 0.9, 0, 1));
    const go = easeInOut(clamp(f / 0.8, 0, 1));
    const into = clamp((f - 0.8) / 0.2, 0, 1);
    letter.position.set(
      lerp(REST[0], SLOT[0], go) - (1 - come) * 3.5,
      lerp(REST[1], SLOT[1], go) +
        Math.sin(go * Math.PI) * 0.75 +
        Math.sin(t * 2) * 0.07 * (1 - go),
      lerp(REST[2], SLOT[2] + 0.55, go) - into * 0.9,
    );
    letter.rotation.set(
      -1.45 * easeInOut(clamp((f - 0.35) / 0.4, 0, 1)),
      0.16 * (1 - go),
      0.05 * (1 - go),
    );
    letter.scale.setScalar(lerp(1, 0.48, go));
    letter.visible = f < 1;
    wings.forEach((w) => {
      w.rotation.y = w.userData.side * (0.35 + Math.sin(t * 9) * 0.5);
    });

    // the box gulps it down
    const gulp =
      posted && f === 1
        ? state.clock.elapsedTime - (post.userData.at ??= state.clock.elapsedTime)
        : 0;
    if (!posted) post.userData.at = undefined;
    const squash = Math.exp(-gulp * 4) * Math.sin(gulp * 16) * 0.07;
    post.scale.set(1 + squash, 1 - squash, 1 + squash);
    post.position.y = -1.58 * squash;

    hearts.forEach((m, i) => {
      const u = (gulp * 0.45 + i / 7) % 1;
      const show = f === 1 ? clamp(gulp * 2, 0, 1) * Math.sin(u * Math.PI) : 0;
      m.position.set(BOX_X + Math.sin(i * 2.4 + u * 2) * (0.5 + u * 0.7), 1.45 + u * 0.9, 0.7);
      m.rotation.set(0, Math.sin(t * 2 + i) * 0.5, Math.sin(i * 5) * 0.3);
      m.scale.setScalar(Math.max(0.001, show));
    });
  });
  return <primitive object={world.root} />;
}
