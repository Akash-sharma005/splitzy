import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { SkyCanvas } from '../../../components/three/SkyCanvas.jsx';
import { useWorld } from '../../../components/three/useWorld.js';
import { drawCode, fitText, panel, roundedBlock, smooth } from '../../../components/three/parts.js';
import { box, mesh, tube } from '../../dashboard/three/islands.js';
import {
  clamp,
  coinMaterials,
  easeOut,
  lerp,
  makeCoin,
  redrawWhenFontsReady,
  roundedRectGeometry,
} from '../../landing/three/assets.js';

/**
 * Your name badge. `show` picks what is there:
 *   home   the badge on its ribbon, with your photo, name and code
 *   photo  an instant photo on a string
 *   upi    the stand from a shop counter
 *   lock   a padlock, open until `locked`
 */
export default function ProfileScene({ paused, onReady, ...world }) {
  return (
    <SkyCanvas paused={paused} onReady={onReady} reach={6}>
      <World {...world} />
    </SkyCanvas>
  );
}

function drawFace(g, x, y, size, letter, img, r = 0) {
  g.save();
  g.beginPath();
  g.roundRect(x, y, size, size, r);
  g.clip();
  const fill = g.createLinearGradient(x, y, x + size, y + size);
  fill.addColorStop(0, '#2557d6');
  fill.addColorStop(1, '#0f766e');
  g.fillStyle = fill;
  g.fillRect(x, y, size, size);
  if (img) g.drawImage(img, x, y, size, size);
  else {
    g.fillStyle = '#fff';
    g.font = `600 ${size * 0.6}px "Fraunces Variable", Georgia, serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(letter, x + size / 2, y + size * 0.54);
  }
  g.restore();
}

function drawBadge(g, w, h, { name = '', letter, img, upiId } = {}) {
  g.fillStyle = '#fff';
  g.beginPath();
  g.roundRect(0, 0, w, h, 60);
  g.fill();
  g.save();
  g.clip();
  g.fillStyle = '#2557d6';
  g.fillRect(0, 0, w, h * 0.2);
  g.restore();
  g.fillStyle = '#fff';
  fitText(g, 'splitzy', w / 2, h * 0.125, w * 0.5, h * 0.09, { font: 'b', weight: 800 });
  drawFace(g, w * 0.07, h * 0.29, w * 0.37, letter, img, 36);
  g.fillStyle = '#161c26';
  fitText(g, name, w * 0.715, h * 0.36, w * 0.48, h * 0.13);
  if (upiId) {
    drawCode(g, w * 0.6, h * 0.48, w * 0.23, '#16368a');
  } else {
    g.fillStyle = '#eaf0fc';
    [0.5, 0.62, 0.74].forEach((y, i) => {
      g.beginPath();
      g.roundRect(w * 0.52, h * y, w * [0.4, 0.4, 0.26][i], h * 0.06, 14);
      g.fill();
    });
  }
}

function drawStand(g, w, h, upiId) {
  g.fillStyle = '#fff';
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#2557d6';
  g.fillRect(0, 0, w, h * 0.17);
  g.fillStyle = '#fff';
  fitText(g, 'PAY ME', w / 2, h * 0.09, w * 0.8, w * 0.1, { font: 'b', weight: 700 });
  drawCode(g, w * 0.16, h * 0.23, w * 0.68, upiId ? '#16368a' : '#d5dbe8');
  g.fillStyle = upiId ? '#161c26' : '#6b7690';
  fitText(g, upiId || 'your UPI ID', w / 2, h * 0.885, w * 0.9, w * 0.095, {
    font: 'b',
    weight: 700,
    min: 0.4,
  });
}

function build() {
  const gold = coinMaterials('gold');
  const root = new THREE.Group();
  const blue = smooth('#2557d6', { roughness: 0.5 });
  const white = smooth('#ffffff');
  const steel = smooth('#e9eef6', { roughness: 0.3, metalness: 0.2 });

  // The badge hangs from the top, so it swings around a point above it.
  const badge = new THREE.Group();
  const card = panel(2.9, 1.86, 1200, drawBadge, roundedRectGeometry(2.9, 1.86, 0.15));
  const back = roundedBlock(3, 1.96, 0.1, 0.17, white);
  back.position.y = card.position.y = -3;
  card.position.z = 0.055;
  const ribbon = smooth('#ffc94a', { roughness: 0.8 });
  const strap = (s) => {
    const m = box(0.24, 3.2, 0.03, ribbon, [s * 0.42, -0.25, -0.02 - s * 0.03]);
    m.rotation.z = -s * 0.24;
    return m;
  };
  badge.add(
    back,
    card,
    strap(-1),
    strap(1),
    box(0.36, 0.3, 0.1, steel, [0, -1.92, 0]),
    box(0.16, 0.14, 0.12, blue, [0, -1.92, 0.01]),
  );

  const print = new THREE.Group();
  const picture = panel(2, 2, 640, (g, w, h, a = {}) =>
    drawFace(g, 0, 0, w, a.letter ?? '', a.img),
  );
  picture.position.set(0, -1.62, 0.035);
  print.add(
    box(2.3, 2.75, 0.05, white, [0, -1.8, 0]),
    picture,
    box(0.14, 0.42, 0.14, smooth('#d59a5f'), [0, -0.42, 0.05]),
    box(0.15, 0.04, 0.15, steel, [0, -0.36, 0.05]),
  );
  const string = mesh(
    new THREE.TubeGeometry(
      new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(-5, 2.6, 0),
        new THREE.Vector3(0, 0.8, 0),
        new THREE.Vector3(5, 2.6, 0),
      ),
      40,
      0.018,
      6,
    ),
    smooth('#8d5a68'),
  );

  const stand = new THREE.Group();
  const code = panel(1.38, 1.86, 640, drawStand);
  code.position.set(0, 0.32, 0.055);
  stand.add(
    roundedBlock(1.52, 2, 0.1, 0.08, blue),
    box(1.74, 0.34, 0.7, blue, [0, -0.88, 0]),
    code,
  );
  stand.children[0].position.y = 0.32;

  const lock = new THREE.Group();
  const ring = new THREE.Group();
  // Turns around its long left leg, like a real one.
  ring.add(
    mesh(new THREE.TorusGeometry(0.5, 0.115, 16, 36, Math.PI), steel, [0.5, 0.42, 0]),
    mesh(new THREE.CylinderGeometry(0.115, 0.115, 1.1, 16), steel, [0, -0.13, 0]),
    mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.46, 16), steel, [1, 0.19, 0]),
  );
  lock.add(
    roundedBlock(1.8, 1.45, 0.62, 0.3, smooth('#ffbf3a', { roughness: 0.35, metalness: 0.2 })),
    mesh(
      new THREE.CylinderGeometry(0.16, 0.16, 0.05, 24),
      blue,
      [0, 0.12, 0.32],
      [Math.PI / 2, 0, 0],
    ),
    box(0.13, 0.42, 0.05, blue, [0, -0.14, 0.32]),
    ring,
  );
  const step = new THREE.Group();
  step.add(
    tube(1.5, 1.5, 0.24, white, [0, -1.17, 0], 56),
    tube(1.85, 1.85, 0.2, smooth('#ff9fb0'), [0, -1.39, 0], 56),
  );
  const coin = makeCoin(gold);

  // simple shapes that float around it
  const toys = [
    [mesh(new THREE.TorusGeometry(0.34, 0.13, 14, 32), smooth('#14b8a6')), -2.2, 1.0, -1.2],
    [mesh(new THREE.SphereGeometry(0.32, 28, 20), smooth('#ff7f8e')), 1.95, 1.5, -2],
    [mesh(new THREE.ConeGeometry(0.32, 0.56, 28), smooth('#7c4dcc')), 1.8, -1.35, -1],
    [mesh(new THREE.CapsuleGeometry(0.15, 0.55, 8, 18), smooth('#ffc94a')), -2.35, -0.95, -0.8],
  ].map(([m, x, y, z]) => {
    m.userData = { x, y, z };
    return m;
  });
  const things = { badge, print, string, stand, lock, step, coin };
  root.add(...Object.values(things), ...toys);
  return {
    root,
    gold,
    coins: [coin],
    ...things,
    card,
    picture,
    code,
    ring,
    toys,
    maps: [card.map, picture.map, code.map],
  };
}

function World({ show = 'home', name = '', photoUrl, upiId, locked = false, x = 0 }) {
  const world = useWorld(build);
  const size = useThree((s) => s.size);
  const start = useRef(null);
  const shut = useRef(0);
  const cheer = useRef(0);
  const seen = useRef({ photoUrl, upiId });

  useEffect(() => {
    const letter = name.trim()[0]?.toUpperCase() || '?';
    let img;
    const draw = () => {
      world.card.redraw({ name, letter, img, upiId });
      world.picture.redraw({ letter, img });
      world.code.redraw(upiId);
    };
    draw();
    redrawWhenFontsReady(draw);
    if (!photoUrl) return undefined;
    const photo = new Image();
    photo.crossOrigin = 'anonymous';
    photo.onload = () => {
      img = photo;
      draw();
    };
    photo.src = photoUrl;
    return () => (photo.onload = null);
  }, [world, name, photoUrl, upiId]);

  // A little swing when something changed.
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
    const { badge, print, string, stand, lock, ring, coin, toys } = world;
    const home = show === 'home';
    const aspect = size.width / size.height;
    const dist = home ? Math.max(6.6, 7.6 / aspect) : Math.max(8.6, 7.6 / aspect);
    state.camera.position.set(0, home || show === 'photo' ? 0.1 : 0.9, dist);
    state.camera.lookAt(0, 0, 0);
    world.root.position.x = x;

    badge.visible = home;
    print.visible = string.visible = show === 'photo';
    stand.visible = show === 'upi';
    lock.visible = show === 'lock';
    world.step.visible = stand.visible || lock.visible;
    coin.visible = (home || show === 'upi') && Boolean(upiId);

    cheer.current = Math.max(0, cheer.current - step / 1.8);
    const jolt = Math.sin(cheer.current * 18) * 0.16 * cheer.current;
    const drop = (1 - easeOut(clamp(t / 0.9, 0, 1))) * 5;
    badge.position.set(0, 2.72 + drop, 0);
    badge.rotation.set(0, Math.sin(t * 0.7) * 0.16 - 0.08, Math.sin(t * 1.1) * 0.022 - 0.03 + jolt);
    print.position.set(0, 1.98 + drop, 0.05);
    print.rotation.set(0, Math.sin(t * 0.7) * 0.12, Math.sin(t * 1.1) * 0.03 + 0.03 + jolt);
    string.position.y = -0.1;
    stand.rotation.y = Math.sin(t * 0.6) * 0.14 - 0.12;
    stand.position.y = -drop;
    lock.position.set(0, -0.32 - drop + Math.abs(jolt), 0);
    lock.rotation.y = Math.sin(t * 0.6) * 0.14 - 0.12;

    coin.scale.setScalar(home ? 0.27 : 0.36);
    coin.position.set(home ? 1.45 : 1.15, (home ? 0.98 : 1.25) + Math.sin(t * 1.6) * 0.06, 0.45);
    coin.rotation.y = t * 1.3 + cheer.current * 8;
    shut.current = lerp(shut.current, locked ? 1 : 0, 1 - Math.pow(0.004, step));
    ring.position.set(-0.5, lerp(1.12, 0.74, shut.current), 0);
    ring.rotation.y = lerp(0.7, 0, shut.current);
    toys.forEach((m, i) => {
      const { x: tx, y, z } = m.userData;
      const squeeze = home ? 1 : 0.8;
      m.position.set(tx * squeeze, y * (home ? 1 : 1.5) + Math.sin(t * 0.9 + i * 1.7) * 0.1, z);
      m.rotation.set(t * 0.3 + i, t * 0.4 + i, 0.4);
    });
  });
  return <primitive object={world.root} />;
}
