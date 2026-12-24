// The three places a group can be: a beach (trip), a living room (flat) and a chai stall (food).
import * as THREE from 'three';
import {
  box,
  foodStall,
  makeMaterials,
  mesh,
  palm,
  tree,
  tube,
} from '../../dashboard/three/islands.js';
import { canvasTexture } from '../../landing/three/assets.js';
import { fitText, panel, roundedBlock, smooth } from '../../../components/three/parts.js';

const flat = (map) => new THREE.MeshBasicMaterial({ map, toneMapped: false });
const ball = (r, material, position) =>
  mesh(new THREE.SphereGeometry(r, 20, 14), material, position);

/** A name on a coloured board. */
function nameBoard(w, h, { back, ink, frame }) {
  const g = new THREE.Group();
  const face = panel(w, h, 1024, (c, cw, ch, name = '') => {
    c.fillStyle = back;
    c.fillRect(0, 0, cw, ch);
    c.fillStyle = ink;
    fitText(c, name, cw / 2, ch * 0.54, cw * 0.88, ch * 0.6);
  });
  face.position.z = 0.045;
  g.add(box(w + 0.1, h + 0.1, 0.08, smooth(frame)), face);
  g.redraw = face.redraw;
  g.map = face.map;
  return g;
}

function beach(M) {
  const root = new THREE.Group();
  const sand = smooth('#f8dda6', { roughness: 1 });
  const water = canvasTexture(16, 256, (g, w, h) => {
    const c = g.createLinearGradient(0, 0, 0, h);
    c.addColorStop(0, '#ffc08a');
    c.addColorStop(0.12, '#57b9c4');
    c.addColorStop(0.55, '#2bb0c4');
    c.addColorStop(1, '#7fe0dd');
    g.fillStyle = c;
    g.fillRect(0, 0, w, h);
  });
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(120, 44), flat(water));
  sea.rotation.x = -Math.PI / 2;
  sea.position.set(0, -0.06, -23);
  // The shore is a wavy edge, with a strip of foam that comes and goes.
  const shore = (material, back, y) => {
    const s = new THREE.Shape();
    s.moveTo(-40, -14);
    for (let x = -40; x <= 40; x += 0.4) {
      s.lineTo(x, back + Math.sin(x * 0.55) * 0.3 + Math.sin(x * 1.3 + 1) * 0.12);
    }
    s.lineTo(40, -14);
    const m = mesh(new THREE.ShapeGeometry(s), material, [0, y, 0], [-Math.PI / 2, 0, 0]);
    m.castShadow = false;
    return m;
  };
  const foam = shore(new THREE.MeshBasicMaterial({ color: '#fff' }), 1.75, -0.04);
  const wet = shore(smooth('#e7c38a', { roughness: 0.5 }), 1.5, -0.02);
  const sun = new THREE.Mesh(
    new THREE.CircleGeometry(3.1, 48),
    new THREE.MeshBasicMaterial({ color: '#fff3c9', toneMapped: false }),
  );
  sun.position.set(-2.4, 3.1, -44.5);
  const glints = Array.from({ length: 7 }, (_, i) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(4.6 - i * 0.5, 0.35 + i * 0.05),
      new THREE.MeshBasicMaterial({ color: '#fff0c2', transparent: true, opacity: 0.75 }),
    );
    m.rotation.x = -Math.PI / 2;
    m.position.set(-2.2 + i * 0.12, -0.05, -40 + i * 4.6);
    return m;
  });
  const palms = [palm(M, 1.55, -0.55, 2.7, -0.9), palm(M, 2.25, -0.2, 2.1, 1)];
  const boat = new THREE.Group();
  const sail = new THREE.Shape([
    new THREE.Vector2(0.04, 0.2),
    new THREE.Vector2(0.75, 0.24),
    new THREE.Vector2(0.04, 1.5),
  ]);
  const white = smooth('#fff', { side: THREE.DoubleSide });
  const left = mesh(new THREE.ShapeGeometry(sail), white);
  left.scale.set(-0.7, 0.85, 1);
  boat.add(
    box(1.1, 0.2, 0.4, M.red, [0, 0.08, 0]),
    box(0.04, 1.6, 0.04, M.wood, [0, 0.8, 0]),
    mesh(new THREE.ShapeGeometry(sail), white),
    left,
  );
  boat.position.set(0.7, 0, -8);
  const shade = new THREE.Group();
  for (let i = 0; i < 8; i++) {
    shade.add(
      mesh(
        new THREE.ConeGeometry(0.95, 0.42, 4, 1, true, (i * Math.PI) / 4, Math.PI / 4),
        smooth(i % 2 ? '#fff' : '#f2595f', { side: THREE.DoubleSide }),
        [0, 1.75, 0],
      ),
    );
  }
  shade.add(tube(0.03, 0.03, 1.8, M.white, [0, 0.9, 0], 8));
  shade.position.set(-1.55, 0, 0.1);
  shade.rotation.z = 0.12;
  const castle = new THREE.Group();
  const wall = smooth('#ecc277', { roughness: 1 });
  [
    [-0.26, 0],
    [0.26, 0],
    [0, -0.18],
  ].forEach(([x, z], i) =>
    castle.add(
      tube(0.12, 0.14, 0.36 + (i === 2 ? 0.2 : 0), wall, [x, 0.18, z]),
      mesh(new THREE.ConeGeometry(0.14, 0.18, 14), M.red, [x, i === 2 ? 0.55 : 0.45, z]),
    ),
  );
  castle.add(box(0.5, 0.22, 0.12, wall, [0, 0.11, 0]));
  castle.position.set(1.35, 0, 1.6);
  castle.scale.setScalar(0.85);
  const sign = nameBoard(1.7, 0.42, { back: '#fff6e4', ink: '#16368a', frame: '#c68a55' });
  sign.position.set(0, 1.5, 0);
  const post = new THREE.Group();
  post.add(
    sign,
    box(0.08, 1.8, 0.06, M.wood, [-0.6, 0.8, -0.06]),
    box(0.08, 1.8, 0.06, M.wood, [0.6, 0.8, -0.06]),
  );
  post.position.set(0.1, 0, -0.35);
  root.add(
    sea,
    foam,
    wet,
    shore(sand, 1.05, 0),
    sun,
    ...glints,
    ...palms.map((p) => p.group),
    boat,
    shade,
    castle,
    post,
    box(0.55, 0.03, 1.05, M.blue, [-1.6, 0.03, 0.85], [0, 0.35, 0]), // towel
    ball(0.17, M.amber, [1.75, 0.17, 1.05]),
  );
  return {
    root,
    sign,
    signRoot: post,
    maps: [water, sign.map],
    spots: [
      [-0.2, 0.55],
      [0.35, 0.8],
      [-0.72, 0.8],
      [0.88, 0.6],
      [1.4, 0.85],
    ],
    coinSpot: [1.2, 2.0, 0.2],
    tick(t) {
      palms.forEach((p, i) => (p.crown.rotation.z = Math.sin(t * 1.2 + i) * 0.06));
      boat.position.x = 0.7 + Math.sin(t * 0.2) * 0.8;
      boat.rotation.z = Math.sin(t * 1.1) * 0.05;
      foam.position.z = Math.sin(t * 0.9) * 0.14;
      glints.forEach((g, i) => (g.scale.x = 1 + Math.sin(t * 1.6 + i * 1.4) * 0.18));
    },
  };
}

function home(M) {
  const root = new THREE.Group();
  const floor = canvasTexture(1024, 512, (g, w, h) => {
    g.fillStyle = '#e2ad78';
    g.fillRect(0, 0, w, h);
    for (let r = 0; r < 8; r++) {
      for (let i = -1; i < 5; i++) {
        g.fillStyle = ['#e6b482', '#dca570', '#e9bb8b'][(r * 2 + i + 3) % 3];
        g.fillRect(i * 256 + (r % 2) * 128 + 2, r * 64 + 2, 252, 60);
      }
    }
  });
  floor.wrapS = floor.wrapT = THREE.RepeatWrapping;
  floor.repeat.set(7, 3.2);
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(30, 14),
    new THREE.MeshStandardMaterial({ map: floor, roughness: 0.75 }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.z = 5.4;
  ground.receiveShadow = true;
  const cushion = smooth('#ff8f6b');
  const seat = smooth('#f2705a');
  const sofa = new THREE.Group();
  const part = (w, h, d, m, x, y, z) => {
    const p = roundedBlock(w, h, d, 0.1, m);
    p.position.set(x, y, z);
    sofa.add(p);
  };
  part(2.5, 0.95, 0.35, seat, 0, 0.62, -0.38);
  part(2.5, 0.36, 0.95, seat, 0, 0.26, 0);
  part(0.32, 0.72, 0.98, seat, -1.32, 0.38, 0);
  part(0.32, 0.72, 0.98, seat, 1.32, 0.38, 0);
  part(1.14, 0.2, 0.8, cushion, -0.58, 0.5, 0.08);
  part(1.14, 0.2, 0.8, cushion, 0.58, 0.5, 0.08);
  const pillow = roundedBlock(0.46, 0.46, 0.18, 0.12, smooth('#ffd15c'));
  pillow.position.set(-0.92, 0.82, 0);
  pillow.rotation.set(-0.25, 0.2, 0.25);
  sofa.add(pillow);
  sofa.position.set(0.1, 0, -0.75);
  // window with a bright morning outside
  const view = panel(1.5, 1.3, 512, (g, w, h) => {
    const c = g.createLinearGradient(0, 0, 0, h);
    c.addColorStop(0, '#8fc6ff');
    c.addColorStop(1, '#e8f5ff');
    g.fillStyle = c;
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#fff6cf';
    g.beginPath();
    g.arc(w * 0.76, h * 0.24, 46, 0, 7);
    g.fill();
    [
      ['#b7cdf0', 0.0, 0.5, 0.24],
      ['#9db9e8', 0.2, 0.38, 0.2],
      ['#c4d6f4', 0.42, 0.58, 0.24],
      ['#a9c2ec', 0.7, 0.46, 0.3],
    ].forEach(([color, x, y, bw]) => {
      g.fillStyle = color;
      g.fillRect(x * w, y * h, bw * w, h);
      g.fillStyle = '#fff3c4';
      for (let i = 0; i < 9; i++) {
        g.fillRect(
          (x + 0.035 + (i % 3) * 0.065) * w,
          (y + 0.07 + Math.floor(i / 3) * 0.12) * h,
          14,
          20,
        );
      }
    });
  });
  const pane = new THREE.Group();
  view.position.z = 0.03;
  const curtain = smooth('#ffe08a');
  pane.add(
    box(1.68, 1.48, 0.05, M.white),
    view,
    box(0.05, 1.3, 0.05, M.white, [0, 0, 0.04]),
    box(1.5, 0.05, 0.05, M.white, [0, 0.05, 0.04]),
    box(1.85, 0.08, 0.24, M.white, [0, -0.76, 0.1]),
    tube(0.03, 0.03, 2.5, M.wood, [0, 0.92, 0.15], 8),
  );
  pane.children.at(-1).rotation.z = Math.PI / 2;
  [-1, 1].forEach((s) => {
    for (let i = 0; i < 4; i++) {
      pane.add(tube(0.07, 0.08, 1.8, curtain, [s * (0.8 + i * 0.11), 0.02, 0.15], 10));
    }
  });
  pane.position.set(-0.55, 2.0, -1.55);
  const sign = nameBoard(1.15, 0.5, { back: '#2557d6', ink: '#fff', frame: '#fff' });
  sign.position.set(1.45, 2.3, -1.52);
  const lamp = new THREE.Group();
  lamp.add(
    tube(0.03, 0.03, 1.9, M.wood, [0, 0.95, 0], 8),
    tube(0.24, 0.26, 0.05, M.wood, [0, 0.02, 0], 20),
    tube(
      0.2,
      0.36,
      0.42,
      smooth('#fff1c9', { emissive: '#ffcf6b', emissiveIntensity: 0.45 }),
      [0, 1.95, 0],
      24,
    ),
  );
  lamp.position.set(2.05, 0, -0.95);
  const plant = new THREE.Group();
  plant.add(tube(0.24, 0.17, 0.42, smooth('#2557d6'), [0, 0.21, 0], 20));
  const leaves = Array.from({ length: 9 }, (_, i) => {
    const leaf = ball(0.3, M.leaf, [0, 0, 0]);
    const a = i * 2.4;
    leaf.scale.set(0.34, 1.25, 0.14);
    leaf.position.set(Math.cos(a) * 0.17, 0.75 + (i % 3) * 0.12, Math.sin(a) * 0.14);
    leaf.rotation.set(Math.sin(a) * 0.5, a, -Math.cos(a) * 0.55);
    return leaf;
  });
  plant.add(...leaves);
  plant.position.set(-1.95, 0, -0.75);
  plant.scale.setScalar(1.25);
  const table = new THREE.Group();
  table.add(
    tube(0.52, 0.52, 0.06, M.white, [0, 0.36, 0], 32),
    tube(0.06, 0.2, 0.36, M.wood, [0, 0.18, 0], 12),
  );
  [
    [-0.2, 0.08],
    [0.18, -0.1],
    [0.2, 0.2],
  ].forEach(([x, z], i) =>
    table.add(tube(0.07, 0.06, 0.13, [M.teal, M.amber, M.blue][i], [x, 0.45, z], 14)),
  );
  table.position.set(0.1, 0, 0.95);
  const rug = tube(1.6, 1.6, 0.03, smooth('#a9dfcb'), [0.1, 0.015, 0.75], 48);
  const rug2 = tube(1.3, 1.3, 0.035, smooth('#eafaf3'), [0.1, 0.017, 0.75], 48);
  const wall = box(
    30,
    9,
    0.1,
    smooth('#d3eee2', { roughness: 1, emissive: '#a9e3cd', emissiveIntensity: 0.5 }),
    [0, 4.5, -1.65],
  );
  wall.castShadow = false;
  root.add(
    ground,
    wall,
    box(30, 0.22, 0.06, M.white, [0, 0.11, -1.57]),
    sofa,
    pane,
    sign,
    lamp,
    plant,
    rug,
    rug2,
    table,
  );
  return {
    root,
    sign,
    maps: [floor, view.map, sign.map],
    spots: [
      [-0.62, 0.95],
      [0.82, 1.0],
      [-1.45, 1.3],
      [1.3, 1.5],
      [0.12, 1.75],
    ],
    coinSpot: [0.1, 1.35, 0.95],
    tick(t) {
      leaves.forEach((l, i) => (l.rotation.x += Math.sin(t * 1.3 + i) * 0.0006));
    },
  };
}

function street(M) {
  const root = new THREE.Group();
  const paving = canvasTexture(512, 512, (g, w) => {
    g.fillStyle = '#cfa27a';
    g.fillRect(0, 0, w, w);
    for (let i = 0; i < 16; i++) {
      g.fillStyle = ['#e2bb95', '#dcb189', '#e8c5a2'][(i * 5) % 3];
      g.fillRect((i % 4) * 128 + 3, Math.floor(i / 4) * 128 + 3, 122, 122);
    }
  });
  paving.wrapS = paving.wrapT = THREE.RepeatWrapping;
  paving.repeat.set(11, 5);
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(30, 14),
    new THREE.MeshStandardMaterial({ map: paving, roughness: 1 }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.z = 5;
  ground.receiveShadow = true;
  const wall = box(
    30,
    9,
    0.1,
    smooth('#ffd470', { roughness: 1, emissive: '#ffbf3a', emissiveIntensity: 0.32 }),
    [0, 4.5, -1.75],
  );
  wall.castShadow = false;
  const shutter = (x) => {
    const g = new THREE.Group();
    g.add(box(1, 1.2, 0.06, M.white));
    [-0.24, 0.24].forEach((dx) => {
      g.add(box(0.42, 1.06, 0.06, M.teal, [dx, 0, 0.03]));
      for (let i = 0; i < 6; i++)
        g.add(box(0.34, 0.05, 0.05, M.white, [dx, -0.4 + i * 0.16, 0.06]));
    });
    g.position.set(x, 2.35, -1.66);
    return g;
  };
  const stall = foodStall(M);
  stall.scale.setScalar(1.35);
  stall.position.set(-0.1, 0, -0.55);
  const kettle = new THREE.Group();
  const steel = smooth('#dfe6f0', { roughness: 0.25, metalness: 0.35 });
  kettle.add(
    mesh(new THREE.SphereGeometry(0.19, 20, 14), steel, [0, 0.16, 0]),
    tube(0.08, 0.1, 0.06, steel, [0, 0.35, 0]),
    mesh(new THREE.TorusGeometry(0.17, 0.022, 8, 20, Math.PI), M.wood, [0, 0.3, 0]),
    mesh(new THREE.CylinderGeometry(0.03, 0.05, 0.26, 10), steel, [0.24, 0.22, 0], [0, 0, -0.8]),
  );
  kettle.position.set(0.75, 1.0, -0.2);
  const steam = Array.from({ length: 4 }, () => {
    const p = new THREE.Mesh(
      new THREE.SphereGeometry(0.12, 12, 10),
      new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, depthWrite: false }),
    );
    return p;
  });
  // marigold garlands along the wall
  const flowers = [];
  const bead = new THREE.SphereGeometry(0.075, 10, 8);
  for (let s = -5; s < 5; s++) {
    for (let i = 0; i < 14; i++) {
      const u = i / 14;
      flowers.push([s * 1.7 + u * 1.7, 3.55 - Math.sin(u * Math.PI) * 0.42, i % 2]);
    }
  }
  const garlands = ['#ff8a1f', '#ffe9a8'].map((color, k) => {
    const mine = flowers.filter((f) => f[2] === k);
    const m = new THREE.InstancedMesh(bead, smooth(color), mine.length);
    mine.forEach(([x, y], i) => m.setMatrixAt(i, new THREE.Matrix4().makeTranslation(x, y, -1.55)));
    m.frustumCulled = false;
    return m;
  });
  const strings = new THREE.Group();
  strings.add(...garlands);
  const sign = nameBoard(1.9, 0.44, { back: '#c8323b', ink: '#fff4d6', frame: '#ffb938' });
  sign.position.set(-0.1, 2.5, 0.12);
  // scooter
  const ride = new THREE.Group();
  const paint = smooth('#2f63ea', { roughness: 0.35 });
  const dark = smooth('#2b3347');
  [-0.48, 0.48].forEach((x) =>
    ride.add(
      mesh(new THREE.TorusGeometry(0.17, 0.065, 10, 24), dark, [x, 0.22, 0]),
      mesh(
        new THREE.CylinderGeometry(0.08, 0.08, 0.08, 14),
        steel,
        [x, 0.22, 0],
        [Math.PI / 2, 0, 0],
      ),
    ),
  );
  const tail = roundedBlock(0.62, 0.36, 0.3, 0.14, paint);
  tail.position.set(-0.4, 0.48, 0);
  const seatPad = roundedBlock(0.56, 0.12, 0.26, 0.04, dark);
  seatPad.position.set(-0.36, 0.72, 0);
  const shield = roundedBlock(0.12, 0.62, 0.36, 0.04, paint);
  shield.position.set(0.36, 0.55, 0);
  shield.rotation.z = 0.25;
  ride.add(
    tail,
    seatPad,
    shield,
    box(0.6, 0.06, 0.26, paint, [0, 0.24, 0]),
    box(0.05, 0.05, 0.56, dark, [0.27, 0.92, 0]),
    ball(0.08, M.lit, [0.42, 0.86, 0]),
  );
  ride.position.set(-2.15, 0, 0.35);
  ride.rotation.y = 0.35;
  ride.scale.setScalar(1.1);
  const tr = tree(M, 2.35, -1, 1.5);
  root.add(
    ground,
    wall,
    shutter(-2.3),
    shutter(2.05),
    stall,
    kettle,
    ...steam,
    strings,
    sign,
    ride,
    tr,
  );
  return {
    root,
    sign,
    maps: [paving, sign.map],
    spots: [
      [-0.55, 0.85],
      [0.15, 1.0],
      [-1.2, 1.15],
      [0.8, 1.35],
      [2.35, 0.75],
    ],
    garlands: strings,
    coinSpot: [1.25, 2.3, 0.4],
    tick(t) {
      steam.forEach((p, i) => {
        const u = (t * 0.35 + i / 4) % 1;
        p.position.set(1.02 + Math.sin(u * 5 + i) * 0.07, 1.35 + u * 0.75, -0.2);
        p.scale.setScalar(0.4 + u);
        p.material.opacity = Math.sin(u * Math.PI) * 0.6;
      });
    },
  };
}

const BUILD = { trip: beach, flat: home, food: street };
export const buildPlace = (kind) => BUILD[kind](makeMaterials());
