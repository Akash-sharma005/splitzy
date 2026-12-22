import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { clamp, easeOut, lerp, redrawWhenFontsReady } from '../../landing/three/assets.js';
import { useRoomEnvironment } from '../../landing/three/useRoomEnvironment.js';
import { buildWorld } from '../../dashboard/three/islands.js';

const KINDS = ['trip', 'flat', 'food']; // same order as buildWorld().islands
// Free spots at the front of each island, [x, z].
const SPOTS = {
  trip: [
    [-0.12, 1.38],
    [0.42, 1.42],
    [-1.32, 0.3],
    [0.95, 1.28],
    [1.5, 0.05],
  ],
  flat: [
    [-0.22, 1.45],
    [0.86, 1.55],
    [-0.75, 1.55],
    [-1.75, 0.2],
    [1.75, 0.65],
  ],
  food: [
    [-0.45, 1.15],
    [0.1, 1.3],
    [-0.95, 1.05],
    [0.6, 1.2],
    [1.4, -0.2],
  ],
};
// How far forward the name board hangs, and where the coin floats.
const SIGN = { trip: 1.72, flat: 2.05, food: 1.68 };
const COIN = { trip: [0.95, 2.35], flat: [-1.15, 2.35], food: [0.95, 2.5] };

const CLOUDS = [
  [-2.7, 1.9],
  [2.9, 1.3],
  [-1.75, -1.7],
  [1.8, -1.9],
  [-5.5, -0.4],
  [5.8, -0.6],
  [7, 2.4],
];

const NOBODY = [];
const FIGURE_SIZE = 1.12;

/** A small figure for one member. */
function person(color) {
  const g = new THREE.Group();
  const cloth = new THREE.MeshStandardMaterial({ color, roughness: 0.6 });
  const skin = new THREE.MeshStandardMaterial({ color: '#f2c39b', roughness: 0.7 });
  const hair = new THREE.MeshStandardMaterial({ color: '#3a2a2a', roughness: 0.9 });
  const add = (geo, mat, y) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.y = y;
    m.castShadow = true;
    g.add(m);
    return m;
  };
  add(new THREE.CapsuleGeometry(0.13, 0.2, 6, 16), cloth, 0.23);
  add(new THREE.SphereGeometry(0.135, 20, 16), skin, 0.56);
  add(new THREE.SphereGeometry(0.143, 20, 12, 0, Math.PI * 2, 0, 1.35), hair, 0.575).rotation.x =
    -0.35;
  g.scale.setScalar(FIGURE_SIZE);
  return g;
}

/** Wooden name board that hangs on the front of the island. */
function board() {
  const cv = document.createElement('canvas');
  cv.width = 1024;
  cv.height = 256;
  const map = new THREE.CanvasTexture(cv);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const wood = new THREE.MeshStandardMaterial({ color: '#b97a45', roughness: 0.9 });
  const face = new THREE.MeshStandardMaterial({ map, roughness: 0.85 });
  const m = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.49, 0.09), [
    wood,
    wood,
    wood,
    wood,
    face,
    wood,
  ]);
  m.castShadow = true;
  const draw = (name) => {
    const g = cv.getContext('2d');
    g.fillStyle = '#fff3e2';
    g.fillRect(0, 0, 1024, 256);
    g.strokeStyle = '#c68a55';
    g.lineWidth = 26;
    g.strokeRect(13, 13, 998, 230);
    let px = 132;
    do g.font = `600 ${px}px "Fraunces Variable", Georgia, serif`;
    while (g.measureText(name).width > 890 && (px -= 6) > 40);
    g.fillStyle = '#16368a';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(name, 512, 138);
    map.needsUpdate = true;
  };
  const dispose = () => {
    m.geometry.dispose();
    [map, wood, face].forEach((x) => x.dispose());
  };
  return { m, draw, dispose };
}

/**
 * One group's island: its name on a wooden board and its members standing on it. New members
 * drop in, and changing `kind` swaps the island. `people` is [{ id, color }], at most 5 shown.
 * `dist`, `look` and `x` frame the island in its box.
 * For expenses: `payerId` holds the gold coin and `outIds` step off the island.
 */
export default function GroupScene({ paused = false, onReady, ...world }) {
  return (
    <Canvas
      aria-hidden="true"
      shadows="percentage"
      dpr={[1, 1.75]}
      frameloop={paused ? 'never' : 'always'}
      camera={{ fov: 30, near: 0.1, far: 80, position: [0, 4, 14] }}
      gl={{ antialias: true, alpha: true }}
      style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
      onCreated={({ gl }) => {
        gl.toneMappingExposure = 1.22;
        requestAnimationFrame(() => onReady?.());
      }}
    >
      <World {...world} />
    </Canvas>
  );
}

function Person({ color }) {
  const figure = useMemo(() => person(color), [color]);
  useEffect(
    () => () =>
      figure.traverse((o) => {
        o.geometry?.dispose();
        o.material?.dispose();
      }),
    [figure],
  );
  return <primitive object={figure} />;
}

function World({
  kind,
  name,
  people,
  dist = 12,
  look = 0.45,
  x = 0,
  plane = true,
  payerId,
  outIds = NOBODY,
}) {
  useRoomEnvironment();
  const { scene } = useThree();
  const root = useRef();
  const coinAt = useRef(null);
  const mouse = useRef({ x: 0, y: 0, sx: 0, sy: 0 });
  const world = useMemo(() => buildWorld(KINDS), []);
  const sign = useMemo(board, []);
  const crowd = useRef(null);
  const shown = people.slice(0, 5);
  const born = useRef({ kind: null, at: 0 });

  useEffect(() => {
    world.gold.list.forEach((m) => {
      m.envMap = scene.environment;
      m.needsUpdate = true;
    });
    scene.environment = null;
    redrawWhenFontsReady(() => world.gold.redraw());
    return () => {
      world.dispose();
      sign.dispose();
    };
  }, [world, sign, scene]);
  useEffect(() => {
    sign.draw(name);
    redrawWhenFontsReady(() => sign.draw(name));
  }, [name, sign]);
  useEffect(() => {
    const move = (e) => {
      if (e.pointerType !== 'mouse') return;
      mouse.current.x = (e.clientX / innerWidth) * 2 - 1;
      mouse.current.y = (e.clientY / innerHeight) * 2 - 1;
    };
    addEventListener('pointermove', move);
    return () => removeEventListener('pointermove', move);
  }, []);

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime;
    if (born.current.kind !== kind) born.current = { kind, at: t };
    const age = t - born.current.at;
    const rise = (1 - easeOut(clamp(age / 0.9, 0, 1))) * 4.5;
    const m = mouse.current;
    const ease = 1 - Math.pow(0.02, Math.min(dt, 0.1));
    m.sx = lerp(m.sx, m.x, ease);
    m.sy = lerp(m.sy, m.y, ease);
    state.camera.position.set(m.sx * 1.3, 3.5 - m.sy * 0.5, dist);
    state.camera.lookAt(0, look, 0);
    root.current.position.x = x;
    root.current.rotation.y = m.sx * 0.15 + Math.sin(t * 0.4) * 0.07;
    const y = Math.sin(t * 0.9) * 0.08 - rise;
    world.islands.forEach((isle, i) => {
      isle.visible = KINDS[i] === kind;
      isle.position.set(0, y, 0);
      const c = world.coins[i];
      const [cx, cy] = COIN[kind];
      c.visible = isle.visible;
      c.scale.setScalar(0.34);
      c.position.set(cx, cy + Math.sin(t * 1.4) * 0.1 - rise, 0.4);
      c.rotation.y = t * 0.9;
    });
    sign.m.visible = Boolean(name);
    sign.m.position.set(0, y - 0.42, SIGN[kind] + 0.1);
    sign.m.rotation.set(-0.06, 0, Math.sin(t * 1.1) * 0.012);
    crowd.current?.children.forEach((p, i) => {
      p.userData.at ??= t + 0.7 + i * 0.25;
      const a = clamp((t - p.userData.at) / 0.7, 0, 1);
      const drop =
        a < 0.6 ? (1 - (a / 0.6) ** 2) * 3 : Math.sin(((a - 0.6) / 0.4) * Math.PI) * 0.18;
      const hop = a === 1 ? Math.max(0, Math.sin(t * 2.2 + i * 1.9)) ** 6 * 0.13 : 0;
      const [px, pz] = SPOTS[kind][i];
      p.visible = a > 0;
      p.position.set(px, y + drop + hop, pz);
      p.rotation.y = Math.sin(t * 0.8 + i) * 0.35;
      const { id } = shown[i];
      const size = outIds.includes(id) && id !== payerId ? 0.001 : FIGURE_SIZE;
      p.scale.setScalar(lerp(p.scale.x, size, ease));
    });

    // The person who paid holds the coin. It glides over when someone else is picked.
    const payer = shown.findIndex((p) => p.id === payerId);
    if (payer >= 0) {
      const coin = world.coins[KINDS.indexOf(kind)];
      const [px, pz] = SPOTS[kind][payer];
      coinAt.current ??= { x: px, z: pz };
      const at = coinAt.current;
      at.x = lerp(at.x, px, ease);
      at.z = lerp(at.z, pz, ease);
      coin.scale.setScalar(0.23);
      coin.position.set(at.x, y + 1.2 + Math.sin(t * 1.6) * 0.05, at.z);
    }
    world.crowns.forEach((c, i) => (c.rotation.z = Math.sin(t * 1.2 + i) * 0.06));
    world.boats.forEach((b) => (b.rotation.y = t * 0.5));
    const a = t * 0.35 + 2.1;
    world.plane.visible = plane;
    world.plane.position.set(Math.cos(a) * 3.6, 2.5 + Math.sin(a * 2) * 0.2, Math.sin(a) * 1.6 - 3);
    world.plane.rotation.set(0.25, -a - Math.PI / 2, 0);
    world.clouds.forEach((c, i) => {
      c.position.set(
        CLOUDS[i][0] + Math.sin(t * 0.12 + i * 1.7) * 0.4,
        CLOUDS[i][1],
        i > 1 && i < 4 ? 1.4 : -2.5,
      );
      c.scale.setScalar(i > 1 && i < 4 ? 0.55 : 0.85);
    });
  });

  return (
    <>
      <hemisphereLight args={['#eaf3ff', '#b9a6d8', 1.5]} />
      <directionalLight
        position={[5, 9, 6]}
        intensity={2.6}
        color="#fff1d6"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-5}
        shadow-camera-right={5}
        shadow-camera-top={5}
        shadow-camera-bottom={-5}
        shadow-bias={-0.0008}
        shadow-normalBias={0.03}
      />
      <directionalLight position={[-6, 3, -4]} intensity={0.7} color="#9fc0ff" />
      <group ref={root}>
        <primitive object={world.root} />
        <primitive object={sign.m} />
        <group ref={crowd}>
          {shown.map((p) => (
            <Person key={p.id} color={p.color} />
          ))}
        </group>
      </group>
    </>
  );
}
