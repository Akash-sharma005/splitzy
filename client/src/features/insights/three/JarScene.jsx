import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { CATEGORY_INFO } from '../../expenses/lib/categories.js';
import { clamp, easeOut, glowTexture, lerp } from '../../landing/three/assets.js';
import { useRoomEnvironment } from '../../landing/three/useRoomEnvironment.js';

// Bead colours: brighter than on white cards, so they glow in the evening light.
const PAINT = {
  food: '#ff7a14',
  travel: '#2563ff',
  stay: '#8b45ff',
  utilities: '#ffc400',
  rent: '#00bfa5',
  shopping: '#ff2f45',
  entertainment: '#ff3dac',
  other: '#b9c4dc',
};
const FULL = 150; // beads in the fullest jar
const BEAD = 0.088;
const JAR = { r: 0.42, h: 1.12 };
const PER_SHELF = 4;
const GAP = 1.12;
const SHELF_GAP = 1.86;

/**
 * Your spending as jars on a kitchen shelf, one per category; more beads means more money. `parts`
 * is [{ category, amountPaise }], biggest first. `only` shows one jar, big. `hover` lifts one.
 */
export default function JarScene({ paused, onReady, ...world }) {
  return (
    <Canvas
      aria-hidden="true"
      shadows="percentage"
      dpr={[1, 1.75]}
      frameloop={paused ? 'never' : 'always'}
      camera={{ fov: 26, near: 0.1, far: 60, position: [0, 0, 12] }}
      gl={{ antialias: true, alpha: true }}
      resize={{ offsetSize: true }}
      style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
      onCreated={({ gl }) => {
        gl.toneMappingExposure = 0.92;
        requestAnimationFrame(() => onReady?.());
      }}
    >
      <World {...world} />
    </Canvas>
  );
}

/** Where each bead rests: loose layers inside the jar, from the bottom up. */
function restingPlaces() {
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const spots = [];
  for (let layer = 0; spots.length < FULL; layer++) {
    const turn = random() * 6;
    [
      [1, 0],
      [5, 0.155],
      [11, 0.315],
    ].forEach(([n, d]) => {
      for (let i = 0; i < n; i++) {
        const a = turn * (d * 9) + (i / n) * Math.PI * 2 + random() * 0.18;
        spots.push([
          Math.cos(a) * d,
          BEAD + 0.03 + layer * 0.108 + (random() - 0.5) * 0.05,
          Math.sin(a) * d,
        ]);
      }
    });
  }
  return spots.slice(0, FULL);
}

function iconTag(category) {
  const { path, color } = CATEGORY_INFO[category];
  const cv = document.createElement('canvas');
  cv.width = cv.height = 192;
  const g = cv.getContext('2d');
  g.fillStyle = '#fffaf0';
  g.beginPath();
  g.roundRect(0, 0, 192, 192, 50);
  g.fill();
  g.translate(30, 30);
  g.scale(5.5, 5.5);
  g.strokeStyle = color;
  g.lineWidth = 2.2;
  g.lineCap = g.lineJoin = 'round';
  g.stroke(new Path2D(path));
  const map = new THREE.CanvasTexture(cv);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return new THREE.Mesh(
    new THREE.PlaneGeometry(0.4, 0.4),
    new THREE.MeshBasicMaterial({ map, transparent: true, toneMapped: false }),
  );
}

function build() {
  const root = new THREE.Group();
  const std = (color, more) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...more });
  const add = (parent, geometry, material, [x, y, z] = [0, 0, 0]) => {
    const m = new THREE.Mesh(geometry, material);
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true;
    parent.add(m);
    return m;
  };

  const wall = add(root, new THREE.PlaneGeometry(60, 40), std('#332b72'), [0, 0, -0.75]);
  wall.castShadow = false;

  const wood = std('#b8743c', { roughness: 0.65 });
  const brass = std('#e9b04a', { roughness: 0.3, metalness: 0.45 });
  const cork = std('#cf9a63', { roughness: 0.95 });
  const width = PER_SHELF * GAP + 0.5;
  const shelves = [0, 1].map(() => {
    const g = new THREE.Group();
    add(g, new THREE.BoxGeometry(width, 0.16, 1.15), wood, [0, -0.08, -0.12]);
    [-1, 1].forEach((side) => {
      add(g, new THREE.BoxGeometry(0.08, 0.42, 0.08), brass, [
        side * (width / 2 - 0.45),
        -0.36,
        -0.68,
      ]);
      const arm = add(g, new THREE.BoxGeometry(0.07, 0.07, 0.8), brass, [
        side * (width / 2 - 0.45),
        -0.34,
        -0.35,
      ]);
      arm.rotation.x = -0.62;
    });
    root.add(g);
    return g;
  });

  const glass = new THREE.MeshPhysicalMaterial({
    color: '#dfeaff',
    transparent: true,
    opacity: 0.1,
    roughness: 0.04,
    metalness: 0,
    clearcoat: 1,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  // The outline of the jar, turned around its middle.
  const outline = [
    [0, 0.01],
    [0.36, 0.01],
    [0.41, 0.04],
    [JAR.r, 0.1],
    [JAR.r, JAR.h - 0.16],
    [0.39, JAR.h - 0.06],
    [0.33, JAR.h],
    [0.33, JAR.h + 0.07],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const glassShape = new THREE.LatheGeometry(outline, 40);
  const shine = new THREE.MeshBasicMaterial({
    color: '#ffffff',
    transparent: true,
    opacity: 0.5,
    depthWrite: false,
  });
  const lidShape = new THREE.CylinderGeometry(0.36, 0.34, 0.14, 32);
  const corkShape = new THREE.CylinderGeometry(0.29, 0.27, 0.1, 24);
  const beadShape = new THREE.SphereGeometry(BEAD, 14, 10);
  const shineShape = new THREE.CapsuleGeometry(0.018, 0.5, 4, 8);
  const spots = restingPlaces();
  const maps = [];
  const jars = Object.fromEntries(
    Object.keys(CATEGORY_INFO).map((category) => {
      const group = new THREE.Group();
      const paint = std(PAINT[category], {
        roughness: 0.38,
        envMapIntensity: 0.5,
        emissive: PAINT[category],
        emissiveIntensity: 0.1,
      });
      const beads = new THREE.InstancedMesh(beadShape, paint, FULL);
      beads.frustumCulled = false;
      beads.castShadow = true;
      const pot = new THREE.Mesh(glassShape, glass);
      pot.renderOrder = 2;
      const glint = new THREE.Mesh(shineShape, shine);
      glint.position.set(-0.27, 0.62, 0.32);
      glint.renderOrder = 3;
      const lid = new THREE.Group();
      add(lid, lidShape, wood, [0, 0.07, 0]);
      add(lid, corkShape, cork, [0, -0.04, 0]);
      add(lid, new THREE.SphereGeometry(0.075, 16, 12), brass, [0, 0.19, 0]);
      const tag = iconTag(category);
      maps.push(tag.material.map);
      group.add(beads, pot, glint, lid, tag);
      group.visible = false;
      root.add(group);
      return [
        category,
        { group, beads, lid, tag, x: null, y: 0, n: 0, up: 0, drops: new Float32Array(FULL) },
      ];
    }),
  );

  // A little plant, where there is room for one more thing.
  const plant = new THREE.Group();
  add(plant, new THREE.CylinderGeometry(0.3, 0.22, 0.44, 24), std('#e8684a'), [0, 0.22, 0]);
  add(plant, new THREE.CylinderGeometry(0.34, 0.34, 0.09, 24), std('#f27d5e'), [0, 0.44, 0]);
  const green = std('#2fae7a', { side: THREE.DoubleSide, roughness: 0.6 });
  const leafShape = new THREE.SphereGeometry(0.13, 12, 10)
    .scale(1, 2.6, 0.35)
    .translate(0, 0.32, 0);
  for (let i = 0; i < 9; i++) {
    const leaf = add(plant, leafShape, green, [0, 0.42, 0]);
    leaf.rotation.set(0, (i / 9) * Math.PI * 2, 0);
    leaf.rotateX(i % 3 ? 0.75 : 0.25);
  }
  root.add(plant);

  // String lights along the wall.
  const curve = new THREE.CatmullRomCurve3(
    [-11, -8.5, -6, -3.5, -1, 1.5, 4, 6.5, 9].map(
      (x, i) => new THREE.Vector3(x, i % 2 ? -0.42 : 0.08, -0.45),
    ),
  );
  const lights = new THREE.Group();
  lights.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 160, 0.014, 6), std('#1a1642')));
  const glow = glowTexture();
  const bulbShape = new THREE.SphereGeometry(0.062, 12, 10).scale(1, 1.3, 1);
  const bulbs = Array.from({ length: 34 }, (_, i) => {
    const p = curve.getPointAt((i + 0.5) / 34);
    const bulb = new THREE.Mesh(
      bulbShape,
      new THREE.MeshBasicMaterial({ color: '#ffe9ae', toneMapped: false }),
    );
    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glow,
        color: '#ffb84d',
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    halo.scale.setScalar(0.85);
    bulb.position.copy(p).y -= 0.09;
    halo.position.copy(bulb.position);
    lights.add(bulb, halo);
    return halo;
  });
  root.add(lights);
  return { root, wall, shelves, jars, spots, plant, lights, bulbs, maps: [...maps, glow] };
}

const dummy = new THREE.Object3D();

function World({ parts, only, hover, wideX = 0 }) {
  useRoomEnvironment();
  const { size, scene } = useThree();
  const world = useMemo(build, []);
  const start = useRef(null);

  useEffect(() => {
    scene.environmentIntensity = 0.35;
    return () => {
      const seen = new Set(world.maps);
      world.root.traverse((o) => {
        if (o.geometry) seen.add(o.geometry);
        if (o.material) seen.add(o.material);
        if (o.isInstancedMesh) seen.add(o);
      });
      seen.forEach((x) => x.dispose());
    };
  }, [world, scene]);

  useFrame((state, dt) => {
    start.current ??= state.clock.elapsedTime;
    const t = state.clock.elapsedTime - start.current;
    const step = Math.min(dt, 0.1);
    const ease = 1 - Math.pow(0.01, step);
    const { shelves, jars, spots, plant, lights, bulbs, root } = world;
    const wide = size.width / size.height;
    const banner = !only && wide > 1.5;

    // How far back to stand so that the shelf fits, and where it sits in the picture.
    const tan = Math.tan((13 * Math.PI) / 180) * 2;
    const dist = only
      ? Math.max(3.9 / tan, 2.9 / tan / wide)
      : banner
        ? 4.75 / tan
        : Math.max(6.9 / tan, 5.25 / tan / wide);
    const tall = dist * tan;
    state.camera.position.set(0, 0.5, dist);
    state.camera.lookAt(0, 0, 0);
    root.position.set(
      banner ? tall * wide * wideX : 0,
      only ? -0.95 : banner ? -0.28 : tall * 0.5 - 2.62,
      0,
    );
    lights.position.y = only ? 2.75 : 2.2;

    const shown = only ? parts.filter((p) => p.category === only) : parts;
    const max = parts[0]?.amountPaise || 1; // the same scale in the pop-up
    // With nothing spent, a few empty jars wait on the shelf.
    const list = shown.length
      ? shown
      : ['food', 'travel', 'rent', 'entertainment', 'shopping', 'utilities', 'stay'].map(
          (category) => ({ category, amountPaise: 0 }),
        );
    const single = Boolean(only);
    shelves[0].position.y = single ? 0 : 0.32;
    shelves[1].position.y = 0.32 - SHELF_GAP;
    shelves[1].visible = !single;

    Object.entries(jars).forEach(([category, o]) => {
      const i = list.findIndex((p) => p.category === category);
      o.group.visible = i >= 0;
      if (i < 0) {
        o.n = 0;
        o.x = null;
        o.drops.fill(0);
        return;
      }
      const row = Math.floor(i / PER_SHELF);
      const x = single ? 0 : ((i % PER_SHELF) - (PER_SHELF - 1) / 2) * GAP;
      const y = shelves[row].position.y;
      if (o.x === null) [o.x, o.y] = [x, y];
      o.x = lerp(o.x, x, ease);
      o.y = lerp(o.y, y, ease);
      o.up = lerp(o.up, hover === category ? 1 : 0, ease);
      const big = single ? 1.75 : 1;
      o.group.position.set(o.x, o.y + o.up * 0.14, 0);
      o.group.scale.setScalar(big);
      o.group.rotation.z = Math.sin(t * 9) * 0.03 * o.up;
      o.tag.position.set(0, single ? -0.045 : -0.08 - o.up * 0.14, single ? 0.29 : 0.47);
      o.tag.scale.setScalar(single ? 0.62 : 0.78);

      // Beads fall in one by one.
      const goal = Math.round((FULL * list[i].amountPaise) / max) || (list[i].amountPaise ? 1 : 0);
      const pour = t - 0.5 - i * 0.12;
      o.n = pour < 0 ? 0 : o.n + clamp(goal - o.n, -step * 170, step * 95);
      let moving = false;
      for (let k = 0; k < FULL; k++) {
        const inside = k < o.n;
        o.drops[k] = clamp(o.drops[k] + (inside ? step / 0.45 : -step / 0.2), 0, 1);
        const d = o.drops[k];
        if (d > 0 && d < 1) moving = true;
        const [bx, by, bz] = spots[k];
        const fall = inside ? (1 - d * d) * 1.5 : 0;
        const slim = 1 - Math.min(1, fall * 0.9) * 0.6; // through the neck of the jar
        dummy.position.set(bx * slim, by + fall, bz * slim);
        dummy.scale.setScalar(d > 0 ? (inside ? 1 : d) : 0);
        dummy.updateMatrix();
        o.beads.setMatrixAt(k, dummy.matrix);
      }
      o.beads.instanceMatrix.needsUpdate = true;
      const open = moving || o.n < goal || pour < 0 ? 1 : 0;
      o.lift = lerp(o.lift ?? 0, open || o.up > 0.3 ? 1 : 0, ease * (open ? 1 : 0.7));
      o.lid.position.set(o.lift * 0.46, JAR.h + 0.09 + easeOut(o.lift) * 0.3, -o.lift * 0.2);
      o.lid.rotation.z = -o.lift * 0.5;
    });

    plant.visible = !single && list.length % PER_SHELF !== 0;
    const last = list.length % PER_SHELF;
    plant.position.set(
      ((last + 3) / 2 - 1.5) * GAP,
      shelves[list.length > PER_SHELF ? 1 : 0].position.y,
      -0.05,
    );
    plant.scale.setScalar(0.95);
    plant.rotation.z = Math.sin(t * 0.9) * 0.02;
    bulbs.forEach((halo, i) => {
      halo.material.opacity = 0.5 + Math.sin(t * 1.7 + i * 2.1) * 0.22;
    });
  });

  return (
    <>
      <ambientLight intensity={0.75} color="#a79cff" />
      <directionalLight
        position={[-3.5, 6, 8]}
        intensity={2.3}
        color="#ffe2b8"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-7}
        shadow-camera-right={7}
        shadow-camera-top={5}
        shadow-camera-bottom={-5}
        shadow-bias={-0.0006}
        shadow-normalBias={0.02}
        shadow-radius={6}
      />
      <pointLight position={[2.4, 3, 2.6]} intensity={16} color="#ffb35c" distance={9} />
      <primitive object={world.root} />
    </>
  );
}
