import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { SkyCanvas } from '../../../components/three/SkyCanvas.jsx';
import { useWorld } from '../../../components/three/useWorld.js';
import { fitText, panel, roundedBlock, smooth } from '../../../components/three/parts.js';
import { box, mesh, tube } from '../../dashboard/three/islands.js';
import { clamp, easeInOut, lerp, redrawWhenFontsReady } from '../../landing/three/assets.js';
import { Person } from './GroupScene.jsx';

const SIZE = 1.2;
const DOOR = { w: 1.35, h: 2.3 };
const BOARD_Y = 3.02;
const BOX_Z = 1.5;
// Where the members stand, in front of the step.
const SPOTS = [
  [-1.3, 0.95],
  [1.3, 0.95],
  [-0.72, 1.4],
  [0.72, 1.4],
  [0, 1.65],
];
// The way out, for whoever leaves.
const WAY = [
  [0, -0.6],
  [0, 0.9],
  [2.9, 1.9],
];

/**
 * The front door of a group, with its name on a board above it. `show` picks what happens:
 *   menu, edit   everyone stands outside
 *   members      the door is wide open
 *   leave        you walk out with your suitcase
 *   archive      the board goes into a box; unarchive: it comes out again
 *   delete       lights off, the door is shut and the board hangs from one chain
 */
export default function DoorScene({ paused, onReady, ...world }) {
  return (
    <SkyCanvas paused={paused} onReady={onReady} reach={6}>
      <World {...world} />
    </SkyCanvas>
  );
}

function build() {
  const root = new THREE.Group();
  const white = smooth('#fff');
  const wood = smooth('#c68a55');
  const brass = smooth('#f0b84a', { roughness: 0.3, metalness: 0.35 });
  const stone = smooth('#efe7fb', { roughness: 1 });

  const wall = box(
    30,
    12,
    0.1,
    smooth('#cdbdf4', { roughness: 1, emissive: '#b39bf0', emissiveIntensity: 0.4 }),
    [0, 6, -0.45],
  );
  wall.castShadow = false;
  const ground = mesh(
    new THREE.PlaneGeometry(30, 14),
    smooth('#b7a2e6', { roughness: 1 }),
    [0, 0, 6.5],
    [-Math.PI / 2, 0, 0],
  );

  // Light from inside, seen when the door opens.
  const inside = new THREE.Mesh(
    new THREE.PlaneGeometry(DOOR.w, DOOR.h),
    new THREE.MeshBasicMaterial({ color: '#ffd98a', toneMapped: false }),
  );
  inside.position.set(0, DOOR.h / 2 + 0.16, -0.38);

  const leaf = new THREE.Group();
  const red = smooth('#f2553f', { roughness: 0.45 });
  const deep = smooth('#d9402c', { roughness: 0.5 });
  const slab = roundedBlock(DOOR.w, DOOR.h, 0.12, 0.05, red);
  slab.position.set(DOOR.w / 2, DOOR.h / 2, 0);
  leaf.add(slab);
  [0.62, 1.62].forEach((y) =>
    [0.38, 0.97].forEach((x) => leaf.add(box(0.4, 0.72, 0.05, deep, [x, y, 0.06]))),
  );
  leaf.add(
    mesh(new THREE.SphereGeometry(0.065, 16, 12), brass, [DOOR.w - 0.12, 1.1, 0.13]),
    box(0.3, 0.07, 0.03, brass, [DOOR.w / 2, 1.13, 0.08]), // letter slot
  );
  leaf.position.set(-DOOR.w / 2, 0.16, -0.26);

  const frame = new THREE.Group();
  [-1, 1].forEach((s) =>
    frame.add(
      box(0.16, DOOR.h + 0.16, 0.3, white, [s * (DOOR.w / 2 + 0.08), DOOR.h / 2 + 0.2, -0.3]),
    ),
  );
  frame.add(
    box(DOOR.w + 0.5, 0.18, 0.4, white, [0, DOOR.h + 0.26, -0.26]),
    box(DOOR.w + 0.9, 0.16, 1.1, stone, [0, 0.08, 0.1]), // step
    box(0.95, 0.03, 0.46, smooth('#7c4dcc', { roughness: 1 }), [0, 0.18, 0.3]), // mat
  );

  // Plants on both sides.
  const leafGreen = smooth('#2fae7a');
  const plants = [-1, 1].map((s) => {
    const g = new THREE.Group();
    g.add(
      tube(0.25, 0.19, 0.4, smooth('#ffb938'), [0, 0.2, 0], 24),
      mesh(new THREE.SphereGeometry(0.34, 20, 16), leafGreen, [0, 0.72, 0]),
      mesh(new THREE.SphereGeometry(0.25, 20, 16), leafGreen, [0, 1.12, 0]),
      mesh(new THREE.SphereGeometry(0.15, 16, 12), leafGreen, [0, 1.42, 0]),
    );
    g.position.set(s * 1.5, 0, 0.05);
    return g;
  });

  // Lamp next to the door.
  const glow = smooth('#fff1c9', { emissive: '#ffcf6b', emissiveIntensity: 0.9 });
  const lamp = new THREE.Group();
  lamp.add(
    box(0.1, 0.1, 0.3, brass, [0, 0.2, -0.1]),
    tube(0.12, 0.09, 0.3, glow, [0, 0, 0.05], 16),
    mesh(new THREE.ConeGeometry(0.17, 0.14, 16), brass, [0, 0.22, 0.05]),
  );
  lamp.position.set(1.18, 2.1, -0.28);

  // The board hangs on two chains, from its top corners.
  const face = panel(2.5, 0.56, 1200, (g, w, h, name = '') => {
    g.fillStyle = '#fffaf0';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#4b2f94';
    fitText(g, name, w / 2, h * 0.54, w * 0.9, h * 0.62);
  });
  face.position.z = 0.05;
  const board = new THREE.Group();
  board.add(roundedBlock(2.64, 0.7, 0.09, 0.08, wood), face);
  const chains = [-1, 1].map((s) => {
    const chain = tube(0.014, 0.014, 0.44, brass, [s * 1.1, BOARD_Y + 0.55, -0.1], 6);
    root.add(
      chain,
      mesh(new THREE.SphereGeometry(0.045, 10, 8), brass, [s * 1.1, BOARD_Y + 0.78, -0.14]),
    );
    return chain;
  });

  // Moving box, for the archive.
  const card = smooth('#d9a066', { roughness: 0.95 });
  const cardIn = smooth('#b97f48', { roughness: 1 });
  const crate = new THREE.Group();
  const [cw, ch, cd] = [2.9, 0.86, 0.8];
  crate.add(
    box(cw, 0.04, cd, cardIn, [0, 0.02, 0]),
    box(cw, ch, 0.04, card, [0, ch / 2, cd / 2]),
    box(cw, ch, 0.04, card, [0, ch / 2, -cd / 2]),
    box(0.04, ch, cd, card, [-cw / 2, ch / 2, 0]),
    box(0.04, ch, cd, card, [cw / 2, ch / 2, 0]),
    box(0.5, 0.1, 0.02, cardIn, [0, ch * 0.62, cd / 2 + 0.02]), // handle
  );
  const flaps = [-1, 1].map((s) => {
    const flap = new THREE.Group();
    flap.position.set(0, ch, (s * cd) / 2);
    flap.add(box(cw, 0.03, cd / 2, card, [0, 0, (-s * cd) / 4]));
    crate.add(flap);
    return flap;
  });
  crate.position.set(0, 0, BOX_Z);

  const suitcase = new THREE.Group();
  suitcase.add(
    roundedBlock(0.36, 0.28, 0.14, 0.05, smooth('#ffb938')),
    box(0.14, 0.05, 0.04, wood, [0, 0.17, 0]),
  );

  root.add(wall, ground, inside, leaf, frame, ...plants, lamp, board, crate, suitcase);
  return {
    root,
    maps: [face.map],
    face,
    leaf,
    inside,
    glow,
    board,
    chains,
    crate,
    flaps,
    suitcase,
  };
}

function World({ show, name, people, myId }) {
  const world = useWorld(build);
  const size = useThree((s) => s.size);
  const crowd = useRef(null);
  const start = useRef(null);
  const since = useRef({ show: null, at: 0 });
  // The one who leaves is always drawn, also in a big group.
  const mine = people.find((p) => p.id === myId);
  const shown = [mine, ...people.filter((p) => p !== mine)].filter(Boolean).slice(0, SPOTS.length);

  useEffect(() => {
    world.face.redraw(name);
    redrawWhenFontsReady(() => world.face.redraw(name));
  }, [name, world]);

  useFrame((state, dt) => {
    start.current ??= state.clock.elapsedTime;
    const t = state.clock.elapsedTime - start.current;
    if (since.current.show !== show) since.current = { show, at: t };
    const now = t - since.current.at; // seconds since this picture started
    const ease = 1 - Math.pow(0.02, Math.min(dt, 0.1)); // same speed at any frame rate
    const { leaf, inside, glow, board, chains, crate, flaps, suitcase } = world;

    const aspect = size.width / size.height;
    const dist = Math.max(4.1 / 0.536, 3.7 / (0.536 * aspect)) + 1.2;
    state.camera.position.set(0, 2.2, dist);
    state.camera.lookAt(0, 1.8, 0);

    const off = show === 'delete';
    const open = { members: 1.9, leave: 1.9, delete: 0 }[show] ?? 0.45;
    leaf.rotation.y = lerp(leaf.rotation.y, -open, ease * 0.6);
    inside.material.color.lerp(new THREE.Color(off ? '#5b4a8f' : '#ffd98a'), ease);
    glow.emissiveIntensity = lerp(glow.emissiveIntensity, off ? 0 : 0.9, ease);

    // The board: on its chains, in the box, or hanging from one chain.
    const packing = show === 'archive' || show === 'unarchive';
    crate.visible = packing;
    const trip = packing ? easeInOut(clamp((now - 0.7) / 1.6, 0, 1)) : 0;
    const packed = show === 'archive' ? trip : packing ? 1 - trip : 0;
    const z = Math.sin(Math.min(packed, 0.5) * Math.PI) * (BOX_Z + 0.1) - 0.1;
    const drop = clamp((packed - 0.35) / 0.65, 0, 1);
    board.position.set(0, lerp(BOARD_Y, 0.44, drop * drop), z);
    board.rotation.set(0, 0, packed ? 0 : Math.sin(t * 1.3) * 0.012);
    if (off) {
      const a = 0.42 + Math.exp(-now * 0.9) * Math.cos(now * 5) * 0.42;
      // Turns around the left chain, so that corner stays where it is.
      board.rotation.z = -a;
      board.position.x = -1.1 + Math.cos(a) * 1.1;
      board.position.y = BOARD_Y + 0.35 - Math.sin(a) * 1.1 - Math.cos(a) * 0.35;
    }
    chains[0].visible = packed < 0.02;
    chains[1].visible = packed < 0.02 && !off;
    const shut = show === 'archive' ? clamp((now - 2.4) / 0.5, 0, 1) : 1 - clamp(now / 0.5, 0, 1);
    flaps.forEach((f, i) => (f.rotation.x = (i ? -1 : 1) * -(1 - shut) * 2.2));

    suitcase.visible = false;
    crowd.current?.children.forEach((p, i) => {
      const [px, pz] = SPOTS[i];
      const hop = Math.max(0, Math.sin(t * 2.2 + i * 1.9)) ** 6 * 0.12;
      const leaving = show === 'leave' && shown[i].id === myId;
      let s = off || (packing && i > 1) ? 0.001 : SIZE;
      if (leaving) {
        const u = (now * 0.3) % 1.25;
        const first = clamp(u / 0.4, 0, 1);
        const next = clamp((u - 0.4) / 0.6, 0, 1);
        const [a, b, c] = WAY;
        const x = lerp(lerp(a[0], b[0], first), c[0], next);
        const at = lerp(lerp(a[1], b[1], first), c[1], next);
        p.position.set(x, 0.16 * (1 - next) + Math.abs(Math.sin(now * 7)) * 0.05, at);
        p.rotation.y = next > 0 ? 1.2 : 0;
        s = u > 1 ? 0.001 : SIZE;
        p.scale.setScalar(s);
        suitcase.visible = u <= 1;
        suitcase.position.set(x + 0.34, p.position.y + 0.26, at + 0.12);
        return;
      }
      p.position.set(px, hop, pz);
      p.rotation.y = show === 'leave' ? 0.5 : Math.sin(t * 0.8 + i) * 0.35;
      p.scale.setScalar(lerp(p.scale.x, s, ease));
    });
  });

  return (
    <>
      <primitive object={world.root} />
      <group ref={crowd}>
        {shown.map((p) => (
          <Person key={p.id} color={p.color} />
        ))}
      </group>
    </>
  );
}
