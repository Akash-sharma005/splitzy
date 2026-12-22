import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { SkyCanvas } from '../../../components/three/SkyCanvas.jsx';
import { cloud, freeWorld, land, makeMaterials, tree } from '../../dashboard/three/islands.js';
import { person } from '../../groups/three/person.js';
import {
  clamp,
  coinMaterials,
  easeOut,
  lerp,
  makeCoin,
  redrawWhenFontsReady,
} from '../../landing/three/assets.js';
import { useRoomEnvironment } from '../../landing/three/useRoomEnvironment.js';
import { MY_COLOR } from '../lib/friends.js';

// Where my island (me) and my friends' islands (at) float: [x, y, z].
const LAYOUTS = {
  wide: {
    me: [2.7, -0.75, 1.2],
    at: [
      [-0.95, 0.3, 0],
      [5.95, -0.15, 0],
      [0.75, 1.55, -2.6],
      [4.35, 1.55, -2.6],
      [7.95, 1.75, -2.6],
    ],
    dist: 12.8,
    look: 0.55,
    size: 1,
  },
  narrow: {
    me: [0, -1.68, 1.5],
    at: [
      [-1.65, -0.6, 0.2],
      [1.6, -0.6, 0.2],
      [-1.2, 1.25, -2.6],
      [1.3, 1.4, -2.6],
    ],
    dist: 15.2,
    look: 0.75,
    size: 0.72,
  },
  // One friend, in the pop-up.
  pair: { me: [-0.95, -1.05, 0.7], at: [[0.95, 0.35, -0.4]], dist: 11.6, look: 0.1, size: 1 },
  pairNarrow: {
    me: [-0.95, -0.2, 0.4],
    at: [[1.05, 0.5, -0.3]],
    dist: 10.4,
    look: 0.55,
    size: 0.85,
  },
};
const CLOUDS = [
  [-6.2, 1.6, -4, 1],
  [2.9, 3, -5, 0.9],
  [-3.1, -1.9, 2, 0.7],
  [6.4, -1.9, 1.6, 0.85],
  [10.4, 0.2, -4, 1],
  [0.6, -2.3, 1.8, 0.6],
];
const COINS_EACH = 3;

/**
 * Me on the biggest island and my friends around me. Gold coins fly from whoever owes to
 * whoever is owed. `friends` is [{ id, color, balancePaise }]. `pins` are elements that are
 * moved along under each friend's island.
 */
export default function FriendsScene({ friends, layout, pins, hover = -1, ...canvas }) {
  // Built again only when who is shown, or who owes, changes.
  const key = friends.map((f) => f.id + f.color + Math.sign(f.balancePaise)).join();
  return (
    <SkyCanvas {...canvas}>
      <World key={key} friends={friends} layout={LAYOUTS[layout]} pins={pins} hover={hover} />
    </SkyCanvas>
  );
}

function build(friends) {
  const M = makeMaterials();
  const gold = coinMaterials('gold');
  const root = new THREE.Group();
  const island = (radius, top, color, seed) => {
    const big = radius > 1.1;
    const group = new THREE.Group();
    const rock = seed % 2 ? M.rock : M.rockWarm;
    const figure = person(color);
    figure.scale.setScalar(big ? 1.75 : 1.5);
    figure.position.set(0.05, 0, 0.15);
    group.add(
      land({ radius, height: radius * 1.45, top: M[top], rock, seed }),
      figure,
      tree(M, -radius * 0.6, -radius * 0.3, big ? 0.95 : 0.7),
    );
    group.userData.figure = figure;
    root.add(group);
    return group;
  };
  const me = island(1.25, 'grass', MY_COLOR, 23);
  const others = friends.map((f, i) =>
    island(0.92, i % 2 ? 'sand' : 'grass', f.color, 11 + i * 13),
  );
  const coins = friends.map((f) =>
    Array.from({ length: f.balancePaise ? COINS_EACH : 0 }, () => {
      const coin = makeCoin(gold);
      root.add(coin);
      return coin;
    }),
  );
  const clouds = CLOUDS.map((c) => cloud(M, ...c));
  root.add(...clouds);
  return { root, gold, me, others, coins, clouds };
}

function World({ friends, layout, pins, hover }) {
  useRoomEnvironment();
  const { scene, size } = useThree();
  const root = useRef();
  const start = useRef(null);
  const lift = useRef([]);
  const mouse = useRef({ x: 0, sx: 0 });
  const point = useMemo(() => new THREE.Vector3(), []);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- see `key` above
  const world = useMemo(() => build(friends), []);

  useEffect(() => {
    world.gold.list.forEach((m) => {
      m.envMap = scene.environment; // only the coins mirror the room
      m.needsUpdate = true;
    });
    scene.environment = null;
    redrawWhenFontsReady(() => world.gold.redraw());
    return () => {
      const coin = world.coins.flat()[0]?.userData.mesh.geometry; // shared with the homepage
      freeWorld(world.root, { keep: coin, extra: [...world.gold.list, ...world.gold.textures] });
    };
  }, [world, scene]);
  useEffect(() => {
    const move = (e) => {
      if (e.pointerType === 'mouse') mouse.current.x = (e.clientX / innerWidth) * 2 - 1;
    };
    addEventListener('pointermove', move);
    return () => removeEventListener('pointermove', move);
  }, []);

  useFrame((state, dt) => {
    start.current ??= state.clock.elapsedTime;
    const t = state.clock.elapsedTime - start.current;
    const ease = 1 - Math.pow(0.02, Math.min(dt, 0.1)); // same speed at any frame rate
    const m = mouse.current;
    m.sx = lerp(m.sx, m.x, ease);
    state.camera.position.set(m.sx * 1.2, 3.4, layout.dist);
    state.camera.lookAt(0, layout.look, 0);
    root.current.rotation.y = m.sx * 0.05;
    root.current.updateMatrixWorld();

    const place = (island, [x, y, z], i, up = 0) => {
      const sunk = (1 - easeOut(clamp(t - 0.12 * i, 0, 1))) * 5; // they rise into view
      island.position.set(x, y + Math.sin(t * 0.9 + i * 1.7) * 0.07 - sunk + up * 0.25, z);
      island.scale.setScalar(layout.size * (1 + up * 0.06));
      const { figure } = island.userData;
      figure.rotation.y = Math.sin(t * 0.8 + i) * 0.3;
      figure.position.y = Math.max(0, Math.sin(t * 2.2 + i * 1.9)) ** 6 * 0.13;
    };
    place(world.me, layout.me, 0);
    world.others.forEach((island, i) => {
      if (!layout.at[i] || !friends[i]) return;
      lift.current[i] = lerp(lift.current[i] ?? 0, hover === i ? 1 : 0, ease);
      place(island, layout.at[i], i + 1, lift.current[i]);

      const theyOwe = friends[i].balancePaise > 0;
      const from = theyOwe ? island.position : world.me.position;
      const to = theyOwe ? world.me.position : island.position;
      const arc = from.distanceTo(to) * 0.24;
      world.coins[i].forEach((coin, k) => {
        const p = (t * 0.22 + k / COINS_EACH + i * 0.13) % 1;
        const hill = Math.sin(p * Math.PI);
        coin.position.lerpVectors(from, to, p);
        coin.position.y += 1.15 * layout.size + hill * arc;
        const shown = clamp(hill * 4, 0.001, 1) * clamp((t - 1.2) * 2, 0.001, 1);
        coin.scale.setScalar(0.19 * layout.size * shown);
        coin.rotation.y = t * 1.6 + k;
      });

      const pin = pins?.current[i];
      if (!pin) return;
      point.copy(island.position);
      point.y -= 0.72 * layout.size;
      point.z += 0.95 * layout.size;
      point.applyMatrix4(root.current.matrixWorld).project(state.camera);
      const x = ((point.x + 1) / 2) * size.width;
      const y = ((1 - point.y) / 2) * size.height;
      pin.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      pin.style.opacity = t > 0.9 ? 1 : 0;
    });
    world.clouds.forEach((c, i) => {
      c.position.x = c.userData.x + Math.sin(t * 0.12 + i * 1.7) * 0.5;
    });
  });

  return (
    <group ref={root}>
      <primitive object={world.root} />
    </group>
  );
}
