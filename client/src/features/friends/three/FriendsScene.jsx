import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { SkyCanvas } from '../../../components/three/SkyCanvas.jsx';
import { useWorld } from '../../../components/three/useWorld.js';
import { smooth } from '../../../components/three/parts.js';
import { makeMaterials, mesh, tube } from '../../dashboard/three/islands.js';
import { person } from '../../groups/three/person.js';
import {
  canvasTexture,
  clamp,
  coinMaterials,
  easeOut,
  lerp,
  makeCoin,
} from '../../landing/three/assets.js';
import { MY_COLOR } from '../lib/friends.js';

const HIGH = 0.62; // table top
/**
 * The table (`rx` by `rz`), who sits where as an angle (90 is nearest to you, where I sit) and
 * how the camera looks at it.
 */
const LAYOUTS = {
  wide: { rx: 2.3, rz: 1.1, at: [163, 17, 222, 270, 318], x: 1.6, eye: [5.1, 6.6], look: 0.86 },
  narrow: { rx: 1.25, rz: 1.15, at: [170, 10, 229, 311], x: 0, eye: [6.6, 9.2], look: 1.75 },
  pair: { rx: 1.05, rz: 1.05, at: [335], x: 0, eye: [4.2, 6.6], look: 0.62, seat: 200 },
  pairNarrow: { rx: 1.05, rz: 1.05, at: [340], x: 0, eye: [3.6, 6], look: 0.72, seat: 200 },
};
const COINS_EACH = 3;

/**
 * My friends and me around one table, seen from above. Gold coins slide across it from whoever
 * owes to whoever is owed. `friends` is [{ id, color, balancePaise }]. `pins` are elements that
 * are kept above each friend's head.
 */
export default function FriendsScene({ friends, layout, pins, hover = -1, ...canvas }) {
  // Built again only when who is shown, or who owes, changes.
  const key = layout + friends.map((f) => f.id + f.color + Math.sign(f.balancePaise)).join();
  return (
    <SkyCanvas fov={34} reach={7} {...canvas}>
      <World key={key} friends={friends} layout={LAYOUTS[layout]} pins={pins} hover={hover} />
    </SkyCanvas>
  );
}

const spot = (layout, deg, out) => {
  const a = (deg * Math.PI) / 180;
  return [Math.cos(a) * (layout.rx + out), Math.sin(a) * (layout.rz + out)];
};

function build(friends, layout) {
  const M = makeMaterials();
  const gold = coinMaterials('gold');
  const root = new THREE.Group();
  const tiles = canvasTexture(256, 256, (g) => {
    ['#f7c3a0', '#fbd8bd', '#fbd8bd', '#f7c3a0'].forEach((c, i) => {
      g.fillStyle = c;
      g.fillRect((i % 2) * 128, Math.floor(i / 2) * 128, 128, 128);
    });
  });
  tiles.wrapS = tiles.wrapT = THREE.RepeatWrapping;
  tiles.repeat.set(32, 32);
  const floor = mesh(
    new THREE.PlaneGeometry(52, 52),
    new THREE.MeshStandardMaterial({ map: tiles, roughness: 0.9 }),
    [0, 0, 0],
    [-Math.PI / 2, 0, 0],
  );
  floor.castShadow = false;
  const oval = (grow, h, y, material) => {
    const m = tube(1, 1, h, material, [0, y, 0], 64);
    m.scale.set(layout.rx + grow, 1, layout.rz + grow);
    return m;
  };
  root.add(
    floor,
    oval(0.02, 0.12, HIGH - 0.06, smooth('#a8623a')),
    oval(-0.16, 0.02, HIGH + 0.005, smooth('#c97f4e')),
    tube(0.28, 0.5, HIGH, smooth('#8a4c2b'), [0, HIGH / 2, 0], 24),
  );

  const sit = (color, deg) => {
    const g = new THREE.Group();
    const [x, z] = spot(layout, deg, 0.34);
    const figure = person(color);
    figure.scale.setScalar(1.85);
    figure.position.y = 0.36;
    g.add(tube(0.3, 0.26, 0.36, smooth('#fff6ea'), [0, 0.18, 0], 24), figure);
    g.position.set(x, 0, z);
    g.rotation.y = Math.atan2(-x, -z);
    g.userData = { figure, x, z };
    root.add(g);
    // a glass of chai in front of everyone
    const [cx, cz] = spot(layout, deg + (layout.rx > 2 ? 9 : 17), -0.32);
    root.add(
      tube(0.085, 0.065, 0.19, smooth('#c8763a', { roughness: 0.25 }), [cx, HIGH + 0.1, cz], 18),
      tube(0.09, 0.087, 0.035, smooth('#fff1dc', { roughness: 0.2 }), [cx, HIGH + 0.2, cz], 18),
    );
    return g;
  };
  const me = sit(MY_COLOR, layout.seat ?? 90);
  const others = friends.map((f, i) => sit(f.color, layout.at[i]));

  // a plate of samosas in the middle
  const plate = new THREE.Group();
  plate.add(
    tube(0.42, 0.32, 0.05, smooth('#fff'), [0, 0.03, 0], 36),
    tube(0.34, 0.34, 0.01, smooth('#dbe9ff'), [0, 0.06, 0], 36),
  );
  for (let i = 0; i < 5; i++) {
    const a = i * 1.257;
    plate.add(
      mesh(
        new THREE.ConeGeometry(0.13, 0.2, 3),
        M.amber,
        i < 4 ? [Math.cos(a) * 0.17, 0.15, Math.sin(a) * 0.17] : [0, 0.27, 0],
        [0, a, 0],
      ),
    );
  }
  plate.position.set(layout.rx > 2 ? 0.1 : 0, HIGH, layout.rx > 2 ? -0.1 : 0);
  root.add(plate);

  const paths = friends.map((f) =>
    Array.from({ length: f.balancePaise ? COINS_EACH : 0 }, () => {
      const coin = makeCoin(gold);
      root.add(coin);
      return coin;
    }),
  );
  return { root, gold, coins: paths.flat(), paths, me, others, maps: [tiles] };
}

function World({ friends, layout, pins, hover }) {
  const world = useWorld(() => build(friends, layout));
  const size = useThree((s) => s.size);
  const root = useRef();
  const start = useRef(null);
  const lift = useRef([]);
  const mouse = useRef({ x: 0, sx: 0 });
  const point = useMemo(() => new THREE.Vector3(), []);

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
    const ease = 1 - Math.pow(0.02, Math.min(dt, 0.1));
    const m = mouse.current;
    m.sx = lerp(m.sx, m.x, ease);
    // Narrower boxes need a camera further away.
    const need = (layout.rx * 2 + 1.7) / (0.611 * (size.width / size.height));
    const far = Math.max(1, layout.x ? 1 : need / Math.hypot(...layout.eye));
    state.camera.position.set(m.sx * 0.8, layout.eye[0] * far, layout.eye[1] * far);
    state.camera.lookAt(0, layout.look, 0);
    root.current.position.x = layout.x;
    root.current.updateMatrixWorld();

    const move = (seat, i, up = 0) => {
      const { figure } = seat.userData;
      const a = clamp((t - 0.12 * i) / 0.6, 0, 1); // they hop onto their stools
      const hop = Math.max(0, Math.sin(t * 2 + i * 1.9)) ** 6 * 0.1;
      figure.position.y = 0.36 + (1 - easeOut(a)) * 2.5 + hop + up * 0.25;
      figure.rotation.y = Math.sin(t * 0.8 + i) * 0.3;
    };
    move(world.me, 0);
    world.others.forEach((seat, i) => {
      lift.current[i] = lerp(lift.current[i] ?? 0, hover === i ? 1 : 0, ease);
      move(seat, i + 1, lift.current[i]);
      const theyOwe = friends[i].balancePaise > 0;
      const from = (theyOwe ? seat : world.me).userData;
      const to = (theyOwe ? world.me : seat).userData;
      world.paths[i].forEach((coin, k) => {
        const p = (t * 0.16 + k / COINS_EACH + i * 0.13) % 1;
        const u = lerp(0.17, 0.83, p);
        coin.position.set(lerp(from.x, to.x, u), HIGH + 0.2, lerp(from.z, to.z, u));
        coin.rotation.set(-0.08, t * 1.4 + k, 0);
        const show = clamp(Math.sin(p * Math.PI) * 5, 0.001, 1) * clamp((t - 0.9) * 2, 0.001, 1);
        coin.scale.setScalar(0.16 * show);
      });

      const pin = pins?.current[i];
      if (!pin) return;
      point.set(seat.userData.x, 2.02 + lift.current[i] * 0.25, seat.userData.z);
      point.applyMatrix4(root.current.matrixWorld).project(state.camera);
      const px = clamp(((point.x + 1) / 2) * size.width, 84, size.width - 84);
      const py = ((1 - point.y) / 2) * size.height;
      pin.style.transform = `translate(${px.toFixed(1)}px, ${py.toFixed(1)}px)`;
      pin.style.opacity = t > 0.7 ? 1 : 0;
    });
  });

  return (
    <group ref={root}>
      <primitive object={world.root} />
    </group>
  );
}
