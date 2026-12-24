import { useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { SkyCanvas } from '../../../components/three/SkyCanvas.jsx';
import { useWorld } from '../../../components/three/useWorld.js';
import { fitText, panel, roundedBlock, smooth } from '../../../components/three/parts.js';
import { box, cloud, makeMaterials, mesh, tree, tube } from '../../dashboard/three/islands.js';
import { clamp, easeOut, redrawWhenFontsReady } from '../../landing/three/assets.js';

const LONG = 3.05; // one wagon with its coupling
const SPEED = 1.5;
const TREES = [0, 2.1, 4.9, 6.4, 9.3, 11.2, 13.8, 16.1, 18];
const ROAD = 20;

/** A little train through green hills. Each wagon carries one piece of news, newest in front. */
export default function TrainScene({ news, narrow, ...canvas }) {
  return (
    <SkyCanvas fov={22} reach={9} {...canvas}>
      <Train news={news} narrow={narrow} />
    </SkyCanvas>
  );
}

const wheel = (r, x, y, z) => {
  const g = new THREE.Group();
  g.add(
    mesh(
      new THREE.CylinderGeometry(r, r, 0.09, 22),
      smooth('#2b3347'),
      [0, 0, 0],
      [Math.PI / 2, 0, 0],
    ),
    mesh(
      new THREE.CylinderGeometry(r * 0.45, r * 0.45, 0.1, 6),
      smooth('#ffcf6b'),
      [0, 0, 0.01],
      [Math.PI / 2, 0, 0],
    ),
  );
  g.position.set(x, y, z);
  g.userData.r = r;
  return g;
};

function build() {
  const M = makeMaterials();
  const root = new THREE.Group();
  const wheels = [];
  const add = (parent, ...w) => {
    wheels.push(...w);
    parent.add(...w);
  };
  const wagons = ['#2557d6', '#f2595f', '#14b8a6'].map((color) => {
    const g = new THREE.Group();
    const body = roundedBlock(2.75, 1.02, 0.95, 0.1, smooth(color, { roughness: 0.5 }));
    body.position.y = 0.86;
    const roof = roundedBlock(2.9, 0.16, 1.1, 0.05, smooth('#fff6e4'));
    roof.position.y = 1.44;
    const sign = panel(2.5, 0.66, 1200, (c, w, h, [first = '', second = ''] = []) => {
      c.fillStyle = '#fffdf6';
      c.beginPath();
      c.roundRect(0, 0, w, h, 44);
      c.fill();
      c.fillStyle = '#161c26';
      fitText(c, first, w / 2, h * 0.3, w * 0.92, 96, { font: 'b', weight: 500 });
      fitText(c, second, w / 2, h * 0.69, w * 0.92, 144);
    });
    sign.position.set(0, 0.88, 0.482);
    g.add(
      body,
      roof,
      sign,
      box(2.6, 0.12, 0.7, smooth('#2b3347'), [0, 0.32, 0]),
      box(0.4, 0.07, 0.1, smooth('#2b3347'), [1.5, 0.36, 0]),
    );
    add(g, ...[-0.95, -0.5, 0.5, 0.95].map((x) => wheel(0.19, x, 0.19, 0.42)));
    g.userData = { sign, body };
    root.add(g);
    return g;
  });

  const engine = new THREE.Group();
  const red = smooth('#e0453f', { roughness: 0.4 });
  const dark = smooth('#2b3347', { roughness: 0.5 });
  const brass = smooth('#ffc94a', { roughness: 0.3, metalness: 0.2 });
  const cab = roundedBlock(0.95, 1.3, 1, 0.08, red);
  cab.position.set(-0.78, 1.05, 0);
  const top = roundedBlock(1.15, 0.14, 1.15, 0.04, dark);
  top.position.set(-0.78, 1.76, 0);
  const lay = [0, 0, Math.PI / 2];
  engine.add(
    cab,
    top,
    box(0.52, 0.46, 0.04, M.glass, [-0.78, 1.32, 0.5]),
    mesh(
      new THREE.CylinderGeometry(0.43, 0.43, 1.45, 28),
      smooth('#22775b', { roughness: 0.45 }),
      [0.4, 0.88, 0],
      lay,
    ),
    mesh(new THREE.CylinderGeometry(0.445, 0.445, 0.07, 28), brass, [0.1, 0.88, 0], lay),
    mesh(new THREE.CylinderGeometry(0.445, 0.445, 0.07, 28), brass, [0.7, 0.88, 0], lay),
    mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.1, 28), dark, [1.14, 0.88, 0], lay),
    mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.08, 18), M.lit, [1.22, 1, 0], lay),
    tube(0.17, 0.1, 0.46, dark, [0.82, 1.48, 0], 18),
    tube(0.19, 0.19, 0.06, brass, [0.82, 1.7, 0], 18),
    mesh(new THREE.SphereGeometry(0.15, 16, 12), brass, [0.3, 1.33, 0]),
    box(2.35, 0.16, 0.75, dark, [0, 0.42, 0]),
    mesh(new THREE.ConeGeometry(0.42, 0.42, 4), red, [1.25, 0.26, 0], [0, Math.PI / 4, -0.5]),
  );
  add(
    engine,
    wheel(0.33, -0.72, 0.33, 0.46),
    wheel(0.33, 0.05, 0.33, 0.46),
    wheel(0.2, 0.72, 0.2, 0.46),
  );
  root.add(engine);
  const puffs = Array.from({ length: 6 }, () => {
    const p = cloud(M, 0, 0, 0, 0.3);
    p.children.forEach((c) => (c.receiveShadow = false));
    root.add(p);
    return p;
  });

  // rails, grass and hills
  const grass = mesh(
    new THREE.PlaneGeometry(70, 30),
    smooth('#8fd694', { roughness: 1 }),
    [0, -0.2, -6],
    [-Math.PI / 2, 0, 0],
  );
  grass.castShadow = false;
  root.add(
    grass,
    box(60, 0.1, 1.9, smooth('#d9c39c', { roughness: 1 }), [0, -0.17, 0]),
    ...[-0.42, 0.42].map((z) =>
      box(60, 0.06, 0.07, smooth('#8d97ab', { roughness: 0.35 }), [0, -0.03, z]),
    ),
  );
  const sleepers = Array.from({ length: 50 }, (_, i) => {
    const s = box(0.16, 0.06, 1.4, M.wood, [i * 0.5 - 12, -0.09, 0]);
    root.add(s);
    return s;
  });
  [
    [-9, 5.2, '#6cc48a', -11],
    [-1.5, 6.4, '#7fd09a', -13],
    [7, 5.6, '#62bb80', -11.5],
    [14, 6.2, '#7fd09a', -13],
    [-16, 6, '#7fd09a', -13],
  ].forEach(([x, r, color, z]) => {
    const h = mesh(new THREE.SphereGeometry(r, 40, 24), smooth(color, { roughness: 1 }), [
      x,
      -1.4,
      z,
    ]);
    h.scale.y = 0.52;
    h.castShadow = false;
    root.add(h);
  });
  const trees = TREES.map((x, i) => {
    const m = tree(M, x, -2.2 - (i % 3) * 0.9, 1 + (i % 2) * 0.35);
    m.position.y = -0.2;
    root.add(m);
    return m;
  });
  const flowers = TREES.map((x, i) => {
    const f = mesh(new THREE.SphereGeometry(0.09, 10, 8), [M.red, M.lit, M.white][i % 3], [
      x,
      -0.1,
      1.35 + (i % 2) * 0.3,
    ]);
    root.add(f);
    return f;
  });
  return {
    root,
    wagons,
    engine,
    wheels,
    puffs,
    sleepers,
    trees,
    flowers,
    maps: wagons.map((w) => w.userData.sign.map),
  };
}

function Train({ news, narrow }) {
  const world = useWorld(build);
  const words = news.map((n) => n.lines.join(' ')).join('|');
  useEffect(() => {
    const draw = () =>
      world.wagons.forEach((w, i) => {
        w.visible = Boolean(news[i]);
        w.userData.sign.redraw(news[i]?.lines);
        if (news[i]?.color) w.userData.body.material.color.set(news[i].color);
      });
    draw();
    redrawWhenFontsReady(draw);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `words` stands for the news
  }, [words, world]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const { camera, size } = state;
    const dist = narrow ? 11.4 : 10;
    camera.position.set(0, narrow ? 2.1 : 1.75, dist);
    camera.lookAt(0, narrow ? 1.4 : 1.05, 0);
    const half = 0.1944 * dist * (size.width / size.height);
    const come = (1 - easeOut(clamp(t / 1.8, 0, 1))) * -14;
    const x = half - (narrow ? 1.5 : 1.9) + come;
    const shake = Math.sin(t * 11) * 0.008;
    world.engine.position.set(x, shake, 0);
    world.wagons.forEach((w, i) =>
      w.position.set(x - 2.88 - i * LONG, Math.sin(t * 11 + i + 1) * 0.008, 0),
    );
    world.wheels.forEach((w) => (w.rotation.z = (-t * SPEED) / w.userData.r));
    const roll = (v, long) => ((((v - t * SPEED) % long) + long) % long) - long / 2;
    world.sleepers.forEach((s, i) => (s.position.x = roll(i * 0.5, 25)));
    world.trees.forEach((m, i) => (m.position.x = roll(TREES[i], ROAD)));
    world.flowers.forEach((m, i) => (m.position.x = roll(TREES[i] + 1, ROAD)));
    world.puffs.forEach((p, i) => {
      const u = (t * 0.32 + i / 6) % 1;
      p.position.set(x + 0.82 - u * 2.6, 1.85 + u * 0.75, 0);
      p.scale.setScalar(Math.max(0.001, 0.1 + Math.sin(u * Math.PI) * 0.34));
    });
  });
  return <primitive object={world.root} />;
}
