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
 * Your own island. `show` picks what stands on it:
 *   home   you, your photo in a frame and your UPI stand
 *   photo  the photo frame, big
 *   upi    the UPI stand, big, like the one on a shop counter
 *   lock   a padlock, open until `locked`
 */
const CLOUDS = [
  [-3.7, 2.7, -4, 0.8],
  [3.4, 2.4, -5, 0.8],
  [-2.6, -1.9, 1.2, 0.55],
  [2.7, -1.6, 1, 0.6],
  [-8.6, 1.5, -4, 0.7],
  [6.6, 0.4, -4, 0.9],
];

export default function ProfileScene({ paused, onReady, ...world }) {
  return (
    <SkyCanvas paused={paused} onReady={onReady} reach={6}>
      <World {...world} />
    </SkyCanvas>
  );
}

/** A board with a picture we draw ourselves on its front. */
function panel(w, h, px, draw) {
  const cv = document.createElement('canvas');
  cv.width = px;
  cv.height = Math.round((px * h) / w);
  const map = new THREE.CanvasTexture(cv);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const m = mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ map, toneMapped: false }),
  );
  m.castShadow = false;
  m.userData.redraw = (...args) => {
    draw(cv.getContext('2d'), cv.width, cv.height, ...args);
    map.needsUpdate = true;
  };
  m.userData.map = map;
  return m;
}

function drawPhoto(g, w, h, letter, img) {
  const fill = g.createLinearGradient(0, 0, w, h);
  fill.addColorStop(0, '#2557d6');
  fill.addColorStop(1, '#0f766e');
  g.fillStyle = fill;
  g.fillRect(0, 0, w, h);
  if (img) {
    g.drawImage(img, 0, 0, w, h);
    return;
  }
  g.fillStyle = '#fff';
  g.font = `600 ${h * 0.6}px "Fraunces Variable", Georgia, serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(letter, w / 2, h * 0.54);
}

/** Only looks like a code. The real one is made when a friend pays you. */
function drawStand(g, w, h, upiId) {
  g.fillStyle = '#fff';
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#2557d6';
  g.fillRect(0, 0, w, h * 0.17);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = '#fff';
  g.font = `700 ${w * 0.1}px "Plus Jakarta Sans", sans-serif`;
  g.fillText('PAY ME', w / 2, h * 0.09);
  const N = 15;
  const cell = (w * 0.68) / N;
  const x0 = w * 0.16;
  const y0 = h * 0.23;
  const corner = (i, j) => (i < 5 && j < 5) || (i > N - 6 && j < 5) || (i < 5 && j > N - 6);
  g.fillStyle = upiId ? '#16368a' : '#d5dbe8';
  for (let i = 0; i < N; i++) {
    for (let j = 0; j < N; j++) {
      if (!corner(i, j) && (i * 7 + j * 13 + i * j * 3) % 5 < 2) {
        g.fillRect(x0 + i * cell, y0 + j * cell, cell + 0.5, cell + 0.5);
      }
    }
  }
  [
    [0, 0],
    [N - 4, 0],
    [0, N - 4],
  ].forEach(([i, j]) => {
    g.lineWidth = cell * 0.8;
    g.strokeStyle = g.fillStyle;
    g.strokeRect(x0 + (i + 0.4) * cell, y0 + (j + 0.4) * cell, cell * 3.2, cell * 3.2);
    g.fillRect(x0 + (i + 1.4) * cell, y0 + (j + 1.4) * cell, cell * 1.2, cell * 1.2);
  });
  g.fillStyle = upiId ? '#161c26' : '#8a93a5';
  const label = upiId || 'your UPI ID';
  let px = w * 0.095;
  do g.font = `700 ${px}px "Plus Jakarta Sans", sans-serif`;
  while (g.measureText(label).width > w * 0.9 && (px -= 2) > 14);
  g.fillText(label, w / 2, h * 0.885);
}

function drawName(g, w, h, name) {
  g.fillStyle = '#fff3e2';
  g.fillRect(0, 0, w, h);
  g.strokeStyle = '#c68a55';
  g.lineWidth = h * 0.09;
  g.strokeRect(h * 0.045, h * 0.045, w - h * 0.09, h - h * 0.09);
  let px = h * 0.52;
  do g.font = `600 ${px}px "Fraunces Variable", Georgia, serif`;
  while (g.measureText(name).width > w * 0.86 && (px -= 6) > 40);
  g.fillStyle = '#16368a';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(name, w / 2, h * 0.54);
}

const box = (w, h, d, material, position, rotation) =>
  mesh(new THREE.BoxGeometry(w, h, d), material, position, rotation);

/** A block with soft corners and edges. */
function roundedBlock(w, h, depth, r) {
  const bevel = 0.06;
  const x = w / 2 - bevel;
  const y = h / 2 - bevel;
  const shape = new THREE.Shape();
  shape.moveTo(-x + r, -y);
  shape.lineTo(x - r, -y).quadraticCurveTo(x, -y, x, -y + r);
  shape.lineTo(x, y - r).quadraticCurveTo(x, y, x - r, y);
  shape.lineTo(-x + r, y).quadraticCurveTo(-x, y, -x, y - r);
  shape.lineTo(-x, -y + r).quadraticCurveTo(-x, -y, -x + r, -y);
  return new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 5,
    curveSegments: 10,
  });
}

function build() {
  const M = makeMaterials();
  const gold = coinMaterials('gold');
  const brass = new THREE.MeshStandardMaterial({
    color: '#f3b93f',
    roughness: 0.35,
    metalness: 0.25,
  });
  const root = new THREE.Group();
  const island = new THREE.Group();

  const photo = new THREE.Group();
  const picture = panel(1.2, 1.2, 512, drawPhoto);
  picture.position.set(0, 1.12, 0.062);
  photo.add(
    box(1.42, 1.42, 0.1, M.wood, [0, 1.12, 0]),
    box(1.28, 1.28, 0.02, M.white, [0, 1.12, 0.05]),
    picture,
    box(0.09, 0.55, 0.09, M.wood, [-0.48, 0.2, 0]),
    box(0.09, 0.55, 0.09, M.wood, [0.48, 0.2, 0]),
  );

  const stand = new THREE.Group();
  const code = panel(0.92, 1.24, 512, drawStand);
  code.position.set(0, 0.8, 0.042);
  stand.add(
    box(1, 1.32, 0.07, M.blue, [0, 0.8, 0]),
    code,
    box(1.16, 0.14, 0.46, M.blue, [0, 0.07, 0]),
  );

  const lock = new THREE.Group();
  const ring = new THREE.Group();
  // Turns around its long left leg, like a real one.
  ring.add(
    mesh(new THREE.TorusGeometry(0.36, 0.085, 14, 32, Math.PI), M.white, [0.36, 0.3, 0]),
    mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.8, 14), M.white, [0, -0.1, 0]),
    mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.34, 14), M.white, [0.72, 0.13, 0]),
  );
  lock.add(
    mesh(roundedBlock(1.24, 0.98, 0.34, 0.2), brass, [0, 0.55, -0.17]),
    mesh(
      new THREE.CylinderGeometry(0.1, 0.1, 0.05, 20),
      M.blue,
      [0, 0.62, 0.23],
      [Math.PI / 2, 0, 0],
    ),
    box(0.08, 0.26, 0.05, M.blue, [0, 0.45, 0.23]),
    ring,
  );

  const me = person('#2557d6');
  const sign = new THREE.Group();
  const name = panel(1.8, 0.45, 1024, drawName);
  name.position.z = 0.05;
  sign.add(box(1.86, 0.5, 0.08, M.wood), name);
  const coin = makeCoin(gold);
  island.add(
    land({ radius: 1.75, height: 2.5, top: M.grass, rock: M.rock, seed: 23 }),
    tree(M, -1.42, -0.75, 1),
    tree(M, 1.35, -0.45, 0.85),
    photo,
    stand,
    lock,
    me,
    sign,
    coin,
  );
  const clouds = CLOUDS.map((c) => cloud(M, ...c));
  root.add(island, ...clouds);
  return {
    root,
    island,
    photo,
    picture,
    stand,
    code,
    lock,
    ring,
    me,
    sign,
    name,
    coin,
    clouds,
    gold,
  };
}

function World({ show = 'home', name = '', photoUrl, upiId, locked = false, x = 0 }) {
  useRoomEnvironment();
  const { scene, size } = useThree();
  const world = useMemo(build, []);
  const start = useRef(null);
  const shut = useRef(0);
  const cheer = useRef(0);
  const seen = useRef({ photoUrl, upiId });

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
        extra: [
          ...world.gold.list,
          ...world.gold.textures,
          ...[world.picture, world.code, world.name].map((p) => p.userData.map),
        ],
      });
  }, [world, scene]);

  useEffect(() => {
    const draw = () => {
      world.name.userData.redraw(name);
      world.code.userData.redraw(upiId);
    };
    draw();
    redrawWhenFontsReady(draw);
  }, [world, name, upiId]);

  useEffect(() => {
    const letter = name.trim()[0]?.toUpperCase() || '?';
    const draw = (img) => world.picture.userData.redraw(letter, img);
    if (!photoUrl) {
      draw();
      redrawWhenFontsReady(() => draw());
      return undefined;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => draw(img);
    img.src = photoUrl;
    return () => (img.onload = null);
  }, [world, name, photoUrl]);

  // A little jump when something new is on the island.
  useEffect(() => {
    if (seen.current.photoUrl !== photoUrl || seen.current.upiId !== upiId) cheer.current = 1;
    seen.current = { photoUrl, upiId };
  }, [photoUrl, upiId]);
  useEffect(() => {
    if (locked) cheer.current = 1;
  }, [locked]);

  useFrame((state, dt) => {
    start.current ??= state.clock.elapsedTime;
    const t = state.clock.elapsedTime - start.current;
    const step = Math.min(dt, 0.1);
    const ease = 1 - Math.pow(0.004, step);
    const { island, photo, stand, lock, ring, me, sign, coin, clouds } = world;
    const home = show === 'home';
    const wide = size.width / size.height;

    const dist = home ? (wide > 1.5 ? 9.4 : Math.max(10.2, 8 / wide)) : Math.max(10.4, 8.4 / wide);
    state.camera.position.set(0, dist * 0.22, dist);
    state.camera.lookAt(0, home ? (wide > 1.5 ? 0.35 : -0.2) : 0.1, 0);

    const rise = (1 - easeOut(clamp(t / 0.9, 0, 1))) * 5;
    island.position.set(x, Math.sin(t * 0.9) * 0.07 - rise - (home ? 0.1 : 0), 0);
    island.rotation.y = Math.sin(t * 0.45) * 0.09;

    photo.visible = home || show === 'photo';
    stand.visible = (home && Boolean(upiId)) || show === 'upi';
    lock.visible = show === 'lock';
    sign.visible = home;
    coin.visible = stand.visible && Boolean(upiId);

    photo.position.set(home ? -0.55 : 0, 0, home ? -0.35 : -0.3);
    photo.scale.setScalar(home ? 1.08 : 1.35);
    photo.rotation.y = home ? 0.1 : 0;
    stand.position.set(home ? 1.1 : 0, 0, home ? 0.35 : -0.1);
    stand.scale.setScalar(home ? 0.62 : 1.3);
    stand.rotation.y = home ? -0.2 : 0;
    lock.scale.setScalar(1.25);

    cheer.current = Math.max(0, cheer.current - step / 1.6);
    const hop = Math.abs(Math.sin(cheer.current * Math.PI * 3)) * 0.35 * cheer.current;
    me.scale.setScalar(home ? 1.75 : 1.5);
    me.position.set(
      home ? 0.36 : 1.18,
      hop + Math.max(0, Math.sin(t * 2.2)) ** 6 * 0.08,
      home ? 0.85 : 0.75,
    );
    me.rotation.y = Math.sin(t * 0.8) * 0.3 - (home ? 0 : 0.35);

    sign.position.set(0, -0.42, 1.82);
    sign.rotation.set(-0.06, 0, Math.sin(t * 1.1) * 0.012);
    coin.scale.setScalar(home ? 0.2 : 0.34);
    coin.position.set(
      home ? 1.1 : -1.05,
      (home ? 1.36 : 1.75) + Math.sin(t * 1.6) * 0.05 + hop,
      0.35,
    );
    coin.rotation.y = t * 1.3 + cheer.current * 8;

    shut.current = lerp(shut.current, locked ? 1 : 0, ease);
    ring.position.set(-0.36, lerp(1.24, 0.98, shut.current), 0);
    ring.rotation.y = lerp(0.7, 0, shut.current);
    clouds.forEach((c, i) => (c.position.x = c.userData.x + Math.sin(t * 0.12 + i * 1.7) * 0.4));
  });
  return <primitive object={world.root} />;
}
