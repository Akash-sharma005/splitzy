import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { SkyCanvas } from '../../../components/three/SkyCanvas.jsx';
import { useWorld } from '../../../components/three/useWorld.js';
import {
  clamp,
  coinMaterials,
  lerp,
  makeCoin,
  redrawWhenFontsReady,
} from '../../landing/three/assets.js';
import { FIGURE_SIZE, person } from './person.js';
import { buildPlace } from './places.js';

const NOBODY = [];
const SIZE = FIGURE_SIZE * 1.12;
// Camera height, the height it looks at and how much of the place must fit.
const VIEW = {
  trip: { eye: 1.75, look: 1.32, tall: 3.15 },
  flat: { eye: 2.1, look: 1.42, tall: 3.1 },
  food: { eye: 1.95, look: 1.5, tall: 3.3 },
};

/**
 * The place a group is in: a beach for a trip, a living room for a flat, a chai stall for food.
 * Its name is on a board and its members stand in it; new members drop in. `people` is
 * [{ id, color }], at most 5 shown. `x` moves the place aside and `lift` moves it down, to leave
 * room for words. For expenses: `payerId` holds the gold coin and `outIds` step out.
 */
export default function GroupScene({ paused, onReady, kind, ...world }) {
  return (
    <SkyCanvas paused={paused} onReady={onReady} reach={7}>
      <World key={kind} kind={kind} {...world} />
    </SkyCanvas>
  );
}

/** One member. Frees its own memory. */
export function Person({ color }) {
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

function World({ kind, name, people, x = 0, lift = 0, zoom = 1, payerId, outIds = NOBODY }) {
  const world = useWorld(() => {
    const place = buildPlace(kind);
    const gold = coinMaterials('gold');
    const coin = makeCoin(gold);
    place.root.add(coin);
    return { ...place, gold, coin, coins: [coin] };
  });
  const size = useThree((s) => s.size);
  const root = useRef();
  const crowd = useRef(null);
  const coinAt = useRef(null);
  const start = useRef(null);
  const mouse = useRef({ x: 0, sx: 0 });
  const shown = people.slice(0, 5);

  useEffect(() => {
    world.sign.redraw(name);
    redrawWhenFontsReady(() => world.sign.redraw(name));
  }, [name, world]);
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
    const view = VIEW[kind];
    const aspect = size.width / size.height;
    // Far enough back for the whole height, and for about 4.6 across.
    const dist = Math.max(view.tall / 0.536, 4.5 / (0.536 * aspect)) / zoom + 0.6;
    state.camera.position.set(m.sx * 0.7, view.eye + lift, dist);
    state.camera.lookAt(0, view.look + lift, 0);
    root.current.position.x = x;
    world.tick(t);
    if (world.garlands) world.garlands.visible = lift >= 0 && lift < 0.2; // else words go here
    (world.signRoot ?? world.sign).visible = Boolean(name);

    crowd.current?.children.forEach((p, i) => {
      p.userData.at ??= t + 0.5 + i * 0.25;
      const a = clamp((t - p.userData.at) / 0.7, 0, 1);
      const drop =
        a < 0.6 ? (1 - (a / 0.6) ** 2) * 3 : Math.sin(((a - 0.6) / 0.4) * Math.PI) * 0.18;
      const hop = a === 1 ? Math.max(0, Math.sin(t * 2.2 + i * 1.9)) ** 6 * 0.13 : 0;
      const [px, pz] = world.spots[i];
      p.visible = a > 0;
      p.position.set(px, drop + hop, pz);
      p.rotation.y = Math.sin(t * 0.8 + i) * 0.35;
      const { id } = shown[i];
      const s = outIds.includes(id) && id !== payerId ? 0.001 : SIZE;
      p.scale.setScalar(lerp(p.scale.x, s, ease));
    });

    // The person who paid holds the coin. It glides over when someone else is picked.
    const payer = shown.findIndex((p) => p.id === payerId);
    const { coin } = world;
    coin.rotation.y = t * 0.9;
    if (payer >= 0) {
      const [px, pz] = world.spots[payer];
      coinAt.current ??= { x: px, z: pz };
      const at = coinAt.current;
      at.x = lerp(at.x, px, ease);
      at.z = lerp(at.z, pz, ease);
      coin.scale.setScalar(0.24);
      coin.position.set(at.x, 1.28 + Math.sin(t * 1.6) * 0.05, at.z);
    } else {
      const [cx, cy, cz] = world.coinSpot;
      coin.scale.setScalar(0.22);
      coin.position.set(cx, cy + Math.sin(t * 1.4) * 0.06, cz);
    }
  });

  return (
    <group ref={root}>
      <primitive object={world.root} />
      <group ref={crowd}>
        {shown.map((p) => (
          <Person key={p.id} color={p.color} />
        ))}
      </group>
    </group>
  );
}
