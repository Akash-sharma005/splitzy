// The three floating islands (trip, flat, food), built from simple shapes in plain three.js.
// No model files to download. Everything here is client-only.
import * as THREE from 'three';
import { coinMaterials, makeCoin } from '../../landing/three/assets.js';

/** Same "random" numbers every time, so the islands always look the same. */
function seeded(seed) {
  let a = seed;
  return () => {
    a = (a * 16807) % 2147483647;
    return a / 2147483647;
  };
}

const matte = (color, extra) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.85, flatShading: true, ...extra });

export function makeMaterials() {
  return {
    grass: matte('#7fd1a0'),
    sand: matte('#f6dfa6'),
    rock: matte('#8a90c4'),
    rockWarm: matte('#a99ad0'),
    trunk: matte('#a8713f'),
    leaf: matte('#2fae7a'),
    wall: matte('#fff3e2'),
    wallWarm: matte('#ffd2b8'),
    white: matte('#ffffff', { roughness: 0.6 }),
    lit: matte('#ffd873', { emissive: '#ffb938', emissiveIntensity: 0.55 }),
    glass: matte('#9cc7ff', { roughness: 0.2, metalness: 0.2 }),
    blue: matte('#2f63ea', { roughness: 0.5 }),
    teal: matte('#14b8a6'),
    amber: matte('#ff9d3b'),
    red: matte('#f2595f'),
    wood: matte('#c68a55'),
    sea: matte('#4cc6e6', { roughness: 0.15, metalness: 0.1 }),
    cloud: new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: 1,
      emissive: '#dfeaff',
      emissiveIntensity: 0.35,
    }),
  };
}

export function mesh(geometry, material, position = [0, 0, 0], rotation = [0, 0, 0]) {
  const m = new THREE.Mesh(geometry, material);
  m.position.set(...position);
  m.rotation.set(...rotation);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

export const box = (w, h, d, material, position, rotation) =>
  mesh(new THREE.BoxGeometry(w, h, d), material, position, rotation);
export const tube = (top, bottom, h, material, position, sides = 14) =>
  mesh(new THREE.CylinderGeometry(top, bottom, h, sides), material, position);

/** A flat-topped chunk of land with a rocky underside. */
export function land({ radius, height, top, rock, seed }) {
  const group = new THREE.Group();
  const random = seeded(seed);
  const SIDES = 26;
  const edge = Array.from({ length: SIDES }, () => radius * (0.93 + random() * 0.12));
  // [share of the radius, height], from the top edge down to the tip
  const rings = [
    [1, 0],
    [1.02, -0.18],
    [0.9, -0.42],
    [0.62, -height * 0.6],
    [0.28, -height * 0.88],
    [0.04, -height],
  ];

  const skin = (list, material) => {
    const pos = [];
    const index = [];
    list.forEach(([share, y]) => {
      const rough = y < -0.3;
      edge.forEach((r, i) => {
        const a = (i / SIDES) * Math.PI * 2;
        const d = r * share * (rough ? 1 + (random() - 0.5) * 0.22 : 1);
        pos.push(Math.cos(a) * d, y + (rough ? (random() - 0.5) * 0.25 : 0), Math.sin(a) * d);
      });
    });
    for (let ring = 0; ring < list.length - 1; ring++) {
      for (let i = 0; i < SIDES; i++) {
        const a = ring * SIDES + i;
        const b = ring * SIDES + ((i + 1) % SIDES);
        index.push(a, b, a + SIDES, b, b + SIDES, a + SIDES);
      }
    }
    const smooth = new THREE.BufferGeometry();
    smooth.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    smooth.setIndex(index);
    const g = smooth.toNonIndexed();
    g.computeVertexNormals();
    return mesh(g, material);
  };

  const under = skin(rings.slice(1), rock);
  under.scale.set(0.965, 1, 0.965); // tucked just inside the grass, so there is no gap
  const outline = new THREE.Shape(
    edge.map((r, i) => {
      const a = (i / SIDES) * Math.PI * 2;
      return new THREE.Vector2(Math.cos(a) * r, -Math.sin(a) * r);
    }),
  );
  const cap = mesh(new THREE.ShapeGeometry(outline), top, [0, 0, 0], [-Math.PI / 2, 0, 0]);
  group.add(skin(rings.slice(0, 3), top), under, cap);
  return group;
}

export function palm(M, x, z, height, lean) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  const PARTS = 6;
  const part = height / PARTS;
  let px = 0;
  for (let i = 0; i < PARTS; i++) {
    const trunk = tube(0.075 - i * 0.006, 0.09 - i * 0.006, part + 0.03, M.trunk, [
      px,
      part * (i + 0.5),
      0,
    ]);
    trunk.rotation.z = -lean * i * 0.12;
    group.add(trunk);
    px += lean * i * 0.045;
  }
  const crown = new THREE.Group();
  crown.position.set(px, height, 0);
  for (let i = 0; i < 8; i++) {
    const leaf = new THREE.Group();
    leaf.rotation.y = (i / 8) * Math.PI * 2;
    [
      [0.3, 0.03, -0.1],
      [0.72, -0.12, -0.55],
      [1.02, -0.42, -1],
    ].forEach(([d, y, bend], k) =>
      leaf.add(box(0.46, 0.035, 0.25 - k * 0.06, M.leaf, [d, y, 0], [0, 0, bend])),
    );
    crown.add(leaf);
  }
  [0, 2, 4].forEach((a) =>
    crown.add(
      mesh(new THREE.IcosahedronGeometry(0.09, 1), M.trunk, [
        Math.cos(a) * 0.13,
        -0.1,
        Math.sin(a) * 0.13,
      ]),
    ),
  );
  group.add(crown);
  return { group, crown };
}

export function tree(M, x, z, size) {
  const group = new THREE.Group();
  group.add(
    tube(0.06, 0.08, 0.4, M.trunk, [0, 0.2, 0], 6),
    mesh(new THREE.IcosahedronGeometry(0.36, 1), M.leaf, [0, 0.66, 0]),
    mesh(new THREE.IcosahedronGeometry(0.25, 1), M.leaf, [0.12, 0.98, 0.04]),
  );
  group.position.set(x, 0, z);
  group.scale.setScalar(size);
  return group;
}

function apartment(M) {
  const g = new THREE.Group();
  g.add(
    box(1.5, 2.3, 1.15, M.wall, [0, 1.15, 0]),
    box(1.62, 0.12, 1.27, M.white, [0, 2.36, 0]),
    box(0.95, 1.45, 1.05, M.wallWarm, [-1.15, 0.72, 0.05]),
    box(1.05, 0.1, 1.15, M.white, [-1.15, 1.48, 0.05]),
    box(0.34, 0.6, 0.06, M.blue, [0, 0.3, 0.59]), // door
    box(0.52, 0.06, 0.3, M.teal, [0, 0.68, 0.68]),
    tube(0.2, 0.2, 0.32, M.blue, [0.4, 2.58, -0.2]), // water tank
    box(0.05, 0.5, 0.05, M.white, [-0.5, 2.65, 0]),
  );
  for (let y = 0; y < 3; y++) {
    if (y > 0) g.add(box(1.5, 0.05, 0.26, M.white, [0, 0.24 + y * 0.68, 0.68]));
    for (let x = 0; x < 3; x++) {
      if (y === 0 && x === 1) continue; // the door is here
      const glass = (x + y) % 3 === 0 ? M.glass : M.lit;
      g.add(box(0.27, 0.36, 0.05, glass, [-0.46 + x * 0.46, 0.5 + y * 0.68, 0.58]));
    }
  }
  for (let y = 0; y < 2; y++) {
    for (let x = 0; x < 2; x++) {
      const glass = x ? M.lit : M.glass;
      g.add(box(0.24, 0.32, 0.05, glass, [-1.36 + x * 0.42, 0.42 + y * 0.6, 0.59]));
    }
  }
  return g;
}

export function foodStall(M) {
  const g = new THREE.Group();
  g.add(box(1.5, 0.62, 0.7, M.wood, [0, 0.36, 0]), box(1.62, 0.07, 0.84, M.white, [0, 0.7, 0]));
  [-0.7, 0.7].forEach((x) =>
    [-0.32, 0.32].forEach((z) => g.add(box(0.06, 1.55, 0.06, M.white, [x, 0.78, z]))),
  );
  for (let i = 0; i < 7; i++) {
    const stripe = i % 2 ? M.white : M.amber;
    const x = -0.741 + i * 0.247;
    g.add(
      box(0.247, 0.06, 1.12, stripe, [x, 1.62, 0.05], [0.28, 0, 0]),
      mesh(
        new THREE.CylinderGeometry(0.123, 0.123, 0.06, 12, 1, false, 0, Math.PI),
        stripe,
        [x, 1.46, 0.6],
        [Math.PI / 2, Math.PI / 2, 0],
      ),
    );
  }
  // bowls of food
  [
    [-0.42, M.red],
    [0, M.amber],
    [0.42, M.leaf],
  ].forEach(([x, food]) =>
    g.add(
      tube(0.16, 0.1, 0.12, M.white, [x, 0.8, 0.08]),
      mesh(new THREE.SphereGeometry(0.13, 12, 8, 0, Math.PI * 2, 0, 1.6), food, [x, 0.85, 0.08]),
    ),
  );
  // a table with three stools
  g.add(
    tube(0.3, 0.3, 0.05, M.white, [1.35, 0.5, 0.5], 18),
    tube(0.04, 0.06, 0.5, M.wood, [1.35, 0.25, 0.5], 8),
  );
  [
    [1, 0.75],
    [1.7, 0.75],
    [1.35, 0.02],
  ].forEach(([x, z]) => g.add(tube(0.12, 0.12, 0.26, M.red, [x, 0.13, z], 10)));
  return g;
}

export function aeroplane(M) {
  const g = new THREE.Group();
  g.add(
    mesh(new THREE.CapsuleGeometry(0.17, 0.8, 6, 14), M.white, [0, 0, 0], [0, 0, Math.PI / 2]),
    box(0.28, 0.035, 1.5, M.blue, [0.02, 0, 0]),
    box(0.2, 0.36, 0.035, M.blue, [-0.5, 0.2, 0], [0, 0, 0.35]),
    box(0.17, 0.03, 0.52, M.blue, [-0.5, 0.05, 0]),
    box(0.12, 0.09, 0.2, M.glass, [0.42, 0.1, 0]),
  );
  g.scale.setScalar(0.85);
  return g;
}

export function cloud(M, x, y, z, size) {
  const g = new THREE.Group();
  [
    [0, 0, 0, 0.5],
    [0.5, -0.06, 0.05, 0.38],
    [-0.5, -0.08, 0, 0.36],
    [0.2, 0.2, -0.1, 0.36],
    [-0.22, 0.14, 0.12, 0.32],
    [0.88, -0.14, 0, 0.22],
  ].forEach(([cx, cy, cz, r]) => {
    const puff = mesh(new THREE.IcosahedronGeometry(r, 3), M.cloud, [cx, cy, cz]);
    puff.castShadow = false;
    g.add(puff);
  });
  g.position.set(x, y, z);
  g.scale.setScalar(size);
  g.userData.x = x;
  return g;
}

function tripIsland(M) {
  const g = new THREE.Group();
  g.add(land({ radius: 1.75, height: 2.5, top: M.sand, rock: M.rockWarm, seed: 11 }));
  const palms = [palm(M, -0.6, -0.5, 1.9, 1), palm(M, 0.3, -0.85, 1.45, -1.1)];
  const sea = tube(0.78, 0.78, 0.05, M.sea, [0.62, 0.03, 0.55], 28);
  sea.scale.set(1.05, 1, 0.8);
  const boat = new THREE.Group();
  boat.position.set(0.7, 0.06, 0.55);
  boat.add(
    box(0.4, 0.1, 0.18, M.wood, [0, 0.05, 0]),
    mesh(new THREE.ConeGeometry(0.16, 0.42, 3), M.white, [0, 0.32, 0]),
  );
  g.add(
    ...palms.map((p) => p.group),
    sea,
    boat,
    mesh(new THREE.ConeGeometry(0.62, 0.32, 10), M.red, [-0.72, 1, 0.72]), // beach umbrella
    tube(0.03, 0.03, 1, M.white, [-0.72, 0.5, 0.72], 6),
    box(0.36, 0.05, 0.72, M.blue, [-0.55, 0.1, 0.9], [0, 0.4, 0]), // towel
  );
  return { group: g, crowns: palms.map((p) => p.crown), boat };
}

function flatIsland(M) {
  const g = new THREE.Group();
  const home = apartment(M);
  home.position.set(0.35, 0, -0.35);
  g.add(
    land({ radius: 2.05, height: 3, top: M.grass, rock: M.rock, seed: 23 }),
    home,
    tree(M, 1.5, 0.1, 1),
    tree(M, -1.35, 0.95, 0.75),
    tree(M, 1.25, 0.9, 0.6),
  );
  for (let i = 0; i < 4; i++) {
    const stone = [0.35 + Math.sin(i) * 0.1, 0.03, 0.55 + i * 0.32];
    g.add(tube(0.15, 0.15, 0.04, M.white, stone, 9));
  }
  return { group: g };
}

function foodIsland(M) {
  const g = new THREE.Group();
  const stall = foodStall(M);
  stall.position.set(-0.3, 0, -0.15);
  g.add(
    land({ radius: 1.7, height: 2.5, top: M.grass, rock: M.rockWarm, seed: 37 }),
    stall,
    tree(M, -1.25, 0.65, 0.65),
    tree(M, 0.9, -0.85, 0.9),
  );
  return { group: g };
}

const BUILD = { trip: tripIsland, flat: flatIsland, food: foodIsland };

/**
 * Frees the GPU memory of everything in `root`, plus `extra` textures and materials. `keep` is a
 * geometry other scenes still use.
 */
export function freeWorld(root, { keep, extra = [] } = {}) {
  root.traverse((o) => {
    if (o.geometry && o.geometry !== keep) o.geometry.dispose();
    [o.material ?? []].flat().forEach((m) => m.dispose());
  });
  extra.forEach((x) => x.dispose());
}

/**
 * Builds the whole world once: one island per entry in `kinds`, in that order. Call dispose()
 * when leaving the page to free GPU memory.
 */
export function buildWorld(kinds = ['trip', 'flat', 'food']) {
  const M = makeMaterials();
  const gold = coinMaterials('gold');
  const root = new THREE.Group();
  const built = kinds.map((kind) => BUILD[kind](M));
  const islands = built.map((b) => b.group);
  const coins = islands.map(() => makeCoin(gold));
  const plane = aeroplane(M);
  const clouds = [
    [-6.2, 1.9, -3, 1],
    [6.3, 2.6, -3.4, 1.15],
    [-1.9, -1.7, 2.1, 0.8],
    [2.3, -1.5, 2.2, 0.62],
    [-5.4, -1.2, 1.2, 0.7],
    [5.8, -1.4, 0.4, 0.85],
    [2.6, 3.7, -4, 0.8],
  ].map((c) => cloud(M, ...c));
  root.add(...islands, ...coins, plane, ...clouds);

  return {
    root,
    islands,
    coins,
    plane,
    clouds,
    crowns: built.flatMap((b) => b.crowns ?? []),
    boats: built.flatMap((b) => b.boat ?? []),
    gold,
    dispose() {
      const coinGeometry = coins[0].userData.mesh.geometry; // shared with the homepage
      freeWorld(root, {
        keep: coinGeometry,
        extra: [...Object.values(M), ...gold.list, ...gold.textures],
      });
    },
  };
}
