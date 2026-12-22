import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { SkyCanvas } from '../../../components/three/SkyCanvas.jsx';
import {
  cloud,
  freeWorld,
  land,
  makeMaterials,
  mesh,
  tree,
} from '../../dashboard/three/islands.js';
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

/**
 * Two islands and one gold coin. The coin shows where the money is:
 *   pay      the payer still holds it
 *   waiting  it hangs in the air until the other person says "I got it"
 *   no       it came back
 *   done     it lands, the islands come level and a bridge joins them
 */
const COIN_AT = { pay: 0, no: 0, waiting: 0.5, done: 1 };
const PLANKS = 9;
const CLOUDS = [
  [-3.4, 2.2, -4, 0.8],
  [3.1, 2.5, -5, 0.8],
  [-2.5, -2.3, 1.4, 0.55],
  [2.5, -2.1, 1.2, 0.6],
];

export default function SettleScene({ payer, receiver, stage, narrow, ...canvas }) {
  return (
    <SkyCanvas {...canvas}>
      <World
        key={payer + receiver}
        payer={payer}
        receiver={receiver}
        stage={stage}
        narrow={narrow}
      />
    </SkyCanvas>
  );
}

function build(payer, receiver) {
  const M = makeMaterials();
  const gold = coinMaterials('gold');
  const root = new THREE.Group();
  const island = (color, top, seed) => {
    const g = new THREE.Group();
    const figure = person(color);
    figure.scale.setScalar(1.85);
    figure.position.set(0, 0, 0.2);
    g.add(
      land({ radius: 1.1, height: 1.7, top: M[top], rock: seed % 2 ? M.rock : M.rockWarm, seed }),
      figure,
      tree(M, seed % 2 ? -0.62 : 0.62, -0.4, 0.85),
    );
    g.userData.figure = figure;
    root.add(g);
    return g;
  };
  const from = island(payer, 'grass', 23);
  const to = island(receiver, 'sand', 24);
  const coin = makeCoin(gold);
  const puff = cloud(M, 0, 0, 0, 0.62);
  const planks = Array.from({ length: PLANKS }, () => {
    const p = mesh(new THREE.BoxGeometry(0.17, 0.07, 0.62), M.wood);
    root.add(p);
    return p;
  });
  const clouds = CLOUDS.map((c) => cloud(M, ...c));
  root.add(coin, puff, ...clouds);
  return { M, gold, root, from, to, coin, puff, planks, clouds };
}

function World({ payer, receiver, stage, narrow }) {
  useRoomEnvironment();
  const { scene, size } = useThree();
  const start = useRef(null);
  const now = useRef({ coin: COIN_AT[stage], level: 0, cloud: 0, bridge: 0 });
  // eslint-disable-next-line react-hooks/exhaustive-deps -- rebuilt by `key`
  const world = useMemo(() => build(payer, receiver), []);

  useEffect(() => {
    world.gold.list.forEach((m) => {
      m.envMap = scene.environment;
      m.needsUpdate = true;
    });
    scene.environment = null;
    redrawWhenFontsReady(() => world.gold.redraw());
    return () =>
      freeWorld(world.root, {
        keep: world.coin.userData.mesh.geometry, // shared with the homepage
        extra: [...world.gold.list, ...world.gold.textures],
      });
  }, [world, scene]);

  useFrame((state, dt) => {
    start.current ??= state.clock.elapsedTime;
    const t = state.clock.elapsedTime - start.current;
    const ease = 1 - Math.pow(0.06, Math.min(dt, 0.1));
    const n = now.current;
    const done = stage === 'done';
    n.coin = lerp(n.coin, COIN_AT[stage], ease);
    n.level = lerp(n.level, done ? 1 : 0, ease);
    n.cloud = lerp(n.cloud, stage === 'waiting' ? 1 : 0, ease);
    n.bridge = lerp(n.bridge, done && n.coin > 0.9 ? 1 : 0, ease * 0.7);

    // Far enough back that both islands fit the width.
    const dist = Math.max(narrow ? 9.8 : 11.4, (9.7 * size.height) / size.width);
    state.camera.position.set(0, dist * 0.25, dist);
    state.camera.lookAt(0, narrow ? 0.28 : 0.05, 0);

    // The payer hangs lower until it is settled: then both are level.
    const place = (g, x, y, i) => {
      const sunk = (1 - easeOut(clamp(t - 0.12 * i, 0, 1))) * 5;
      const bob = Math.sin(t * 0.9 + i * 1.7) * 0.07 * (1 - n.level);
      g.position.set(x, y + bob - sunk, 0);
      const { figure } = g.userData;
      figure.rotation.y = lerp(Math.sin(t * 0.8 + i) * 0.3, i ? -0.5 : 0.5, n.level);
      const cheer = Math.abs(Math.sin(t * 4 + i * 1.2)) * 0.22 * n.level;
      figure.position.y = cheer + Math.max(0, Math.sin(t * 2.2 + i * 1.9)) ** 6 * 0.1;
    };
    const flat = narrow ? -0.35 : -0.3;
    place(world.from, -1.33, lerp(narrow ? -0.6 : -0.95, flat, n.level), 0);
    place(world.to, 1.33, lerp(narrow ? 0 : 0.35, flat, n.level), 1);

    const a = world.from.position;
    const b = world.to.position;
    const p = n.coin;
    const hill = Math.sin(p * Math.PI);
    world.coin.position.lerpVectors(a, b, p);
    world.coin.position.y += 1.72 + hill * (narrow ? 0.05 : 0.45) + Math.sin(t * 1.6) * 0.05;
    world.coin.position.z += 0.2;
    world.coin.scale.setScalar(lerp(0.27, 0.4, hill));
    world.coin.rotation.y = t * 1.3;
    world.puff.position.copy(world.coin.position);
    world.puff.position.y -= 0.58;
    world.puff.position.x -= 0.08;
    world.puff.scale.setScalar(Math.max(0.001, 0.62 * n.cloud));

    world.planks.forEach((plank, i) => {
      const u = i / (PLANKS - 1);
      const grown = clamp(n.bridge * (PLANKS + 2) - i, 0.001, 1);
      const arch = Math.sin(u * Math.PI) * 0.26;
      plank.position.set(lerp(a.x + 0.66, b.x - 0.66, u), a.y + 0.05 + arch, 0.28);
      plank.rotation.z = Math.cos(u * Math.PI) * 0.5;
      plank.scale.setScalar(grown);
    });
    world.clouds.forEach((c, i) => {
      c.position.x = c.userData.x + Math.sin(t * 0.12 + i * 1.7) * 0.4;
    });
  });
  return <primitive object={world.root} />;
}
