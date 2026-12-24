import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { SkyCanvas } from '../../../components/three/SkyCanvas.jsx';
import { useWorld } from '../../../components/three/useWorld.js';
import { fitText, panel, roundedBlock, smooth } from '../../../components/three/parts.js';
import { mesh, tube } from '../../dashboard/three/islands.js';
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
 * Two phones and one gold coin. The coin shows where the money is:
 *   pay      the payer's phone still has it
 *   waiting  it hangs between the phones until the other person says "I got it"
 *   no       it came back
 *   done     it is in the other phone, and both show a tick
 */
const COIN_AT = { pay: 0, no: 0, waiting: 0.5, done: 1 };
const DOTS = 12;
const PAPER = ['#2557d6', '#f2595f', '#ffc94a', '#7c4dcc', '#ffffff'];

export default function SettleScene({ payer, receiver, stage, amount, narrow, ...canvas }) {
  return (
    <SkyCanvas reach={6} {...canvas}>
      <World key={payer.color + receiver.color} {...{ payer, receiver, stage, amount, narrow }} />
    </SkyCanvas>
  );
}

function drawScreen(g, w, h, { who, side, stage, amount } = {}) {
  if (!who) return;
  const done = stage === 'done';
  g.fillStyle = done ? '#d5f7e6' : '#ffffff';
  g.beginPath();
  g.roundRect(0, 0, w, h, 56);
  g.fill();
  if (!stage) return; // the still picture has empty screens
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const disc = (y, r, color) => {
    g.fillStyle = color;
    g.beginPath();
    g.arc(w / 2, y, r, 0, 7);
    g.fill();
  };
  disc(h * 0.24, 84, who.color);
  g.fillStyle = '#fff';
  g.font = '700 84px "Plus Jakarta Sans", sans-serif';
  g.fillText(who.name[0]?.toUpperCase() ?? '', w / 2, h * 0.245);
  g.fillStyle = '#161c26';
  fitText(g, who.name, w / 2, h * 0.42, w * 0.84, 60, { font: 'b', weight: 700 });
  if (done) {
    disc(h * 0.68, 104, '#0f766e');
    g.strokeStyle = '#fff';
    g.lineWidth = 26;
    g.lineCap = g.lineJoin = 'round';
    g.beginPath();
    g.moveTo(w / 2 - 46, h * 0.685);
    g.lineTo(w / 2 - 12, h * 0.685 + 34);
    g.lineTo(w / 2 + 50, h * 0.685 - 38);
    g.stroke();
    return;
  }
  const waiting = stage === 'waiting';
  const label = side === 'payer' ? (waiting ? 'Sent' : 'To pay') : waiting ? 'Got it?' : 'To get';
  g.fillStyle = '#161c26';
  if (amount) fitText(g, amount, w / 2, h * 0.6, w * 0.84, 92);
  g.fillStyle = side === 'payer' ? '#2557d6' : '#e6f7f1';
  g.beginPath();
  g.roundRect(w * 0.14, h * 0.74, w * 0.72, 104, 52);
  g.fill();
  g.fillStyle = side === 'payer' ? '#fff' : '#0f766e';
  g.font = '700 46px "Plus Jakarta Sans", sans-serif';
  g.fillText(label, w / 2, h * 0.74 + 54);
}

function build() {
  const gold = coinMaterials('gold');
  const root = new THREE.Group();
  const phone = (x, turn) => {
    const g = new THREE.Group();
    const screen = panel(1.16, 2.16, 480, drawScreen, roundedRectGeometry(1.16, 2.16, 0.14));
    screen.position.z = 0.082;
    const body = roundedBlock(1.32, 2.32, 0.16, 0.18, smooth('#1c2740', { roughness: 0.35 }));
    g.add(body, screen);
    g.position.set(x, 0, 0);
    g.rotation.y = turn;
    g.userData.screen = screen;
    root.add(g);
    // each stands on its own round step
    root.add(
      tube(0.98, 0.98, 0.2, smooth('#ffffff'), [x, -1.32, 0], 48),
      tube(1.18, 1.18, 0.16, smooth('#8fe0c8'), [x, -1.5, 0], 48),
    );
    return g;
  };
  const from = phone(-1.12, 0.34);
  const to = phone(1.12, -0.34);
  const floor = mesh(
    new THREE.CircleGeometry(30, 32),
    smooth('#b4eedb', { roughness: 1, emissive: '#8fe8cd', emissiveIntensity: 0.45 }),
    [0, -1.58, 0],
    [-Math.PI / 2, 0, 0],
  );
  floor.castShadow = false;
  const coin = makeCoin(gold);
  const ring = new THREE.Group();
  for (let i = 0; i < DOTS; i++) {
    const a = (i / DOTS) * Math.PI * 2;
    ring.add(
      mesh(new THREE.SphereGeometry(0.045, 12, 10), smooth('#0f766e'), [
        Math.cos(a) * 0.62,
        Math.sin(a) * 0.62,
        0,
      ]),
    );
  }
  const paper = Array.from({ length: 34 }, (_, i) => {
    const m = mesh(
      new THREE.PlaneGeometry(0.1, 0.16),
      smooth(PAPER[i % 5], { side: THREE.DoubleSide }),
    );
    root.add(m);
    return m;
  });
  root.add(floor, coin, ring);
  return {
    root,
    gold,
    from,
    to,
    coin,
    coins: [coin],
    ring,
    paper,
    maps: [from, to].map((p) => p.userData.screen.map),
  };
}

function World({ payer, receiver, stage, amount, narrow }) {
  const world = useWorld(build);
  const size = useThree((s) => s.size);
  const start = useRef(null);
  const now = useRef({ coin: COIN_AT[stage] ?? 0.5, done: 0, wait: 0 });
  useEffect(() => {
    const draw = () => {
      const more = { stage, amount };
      world.from.userData.screen.redraw({ who: payer, side: 'payer', ...more });
      world.to.userData.screen.redraw({ who: receiver, side: 'receiver', ...more });
    };
    draw();
    redrawWhenFontsReady(draw);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- their colours rebuild the scene
  }, [world, stage, amount, payer.name, receiver.name]);

  useFrame((state, dt) => {
    start.current ??= state.clock.elapsedTime;
    const t = state.clock.elapsedTime - start.current;
    const ease = 1 - Math.pow(0.06, Math.min(dt, 0.1));
    const n = now.current;
    n.coin = lerp(n.coin, COIN_AT[stage] ?? 0.5, ease);
    n.done = lerp(n.done, stage === 'done' && n.coin > 0.9 ? 1 : 0, ease);
    n.wait = lerp(n.wait, stage === 'waiting' ? 1 : 0, ease);
    const dist = Math.max(narrow ? 8.4 : 9.4, 8.7 * (size.height / size.width));
    state.camera.position.set(0, 1.1, dist);
    state.camera.lookAt(0, narrow ? 0.12 : 0.18, 0);

    [world.from, world.to].forEach((p, i) => {
      const rise = (1 - easeOut(clamp((t - i * 0.15) / 0.8, 0, 1))) * 4;
      const cheer = Math.abs(Math.sin(t * 4 + i)) * 0.14 * n.done;
      p.position.y = 0.02 - rise + cheer;
      p.rotation.z = Math.sin(t * 0.9 + i * 2) * 0.012;
    });
    // From above the payer's phone, over the gap, down onto the other one.
    const hill = Math.sin(n.coin * Math.PI);
    const { coin, ring } = world;
    coin.position.set(
      lerp(-1.12, 1.12, n.coin),
      1.55 - hill * 0.12 + Math.sin(t * 1.6) * 0.05,
      0.35 + hill * 0.35,
    );
    coin.scale.setScalar(lerp(0.3, 0.42, hill));
    coin.rotation.y = t * 1.3;
    ring.position.copy(coin.position);
    ring.rotation.z = -t * 0.7;
    ring.scale.setScalar(Math.max(0.001, n.wait));
    ring.children.forEach((d, i) => d.scale.setScalar(0.6 + 0.6 * ((i / DOTS + 1) % 1)));
    world.paper.forEach((m, i) => {
      const u = (t * 0.28 + i * 0.618) % 1;
      m.position.set(Math.sin(i * 12.9) * 2.6, 2.7 - u * 4.1, Math.cos(i * 7.7) * 1.1 - 0.4);
      m.rotation.set(t * 2 + i, t * 1.4 + i, 0);
      m.scale.setScalar(Math.max(0.001, n.done));
    });
  });
  return <primitive object={world.root} />;
}
