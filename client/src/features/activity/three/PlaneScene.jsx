import { useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { SkyCanvas } from '../../../components/three/SkyCanvas.jsx';
import { aeroplane, cloud, freeWorld, makeMaterials } from '../../dashboard/three/islands.js';
import { canvasTexture, clamp, easeOut, redrawWhenFontsReady } from '../../landing/three/assets.js';

const W = 4.6; // banner size
const H = 0.72;
const CLOUDS = [
  [-6, 0.9, -3, 0.9],
  [5.6, 1.1, -4, 1],
  [2.6, -1.35, 1, 0.6],
  [-1.6, -1.6, 0, 0.75],
  [8.4, -0.7, -2, 0.8],
  [-8.5, -1, -2, 0.9],
];

/** A small plane that pulls the latest news across the sky. */
export default function PlaneScene({ text, narrow, ...canvas }) {
  return (
    <SkyCanvas fov={24} {...canvas}>
      <Plane text={text} narrow={narrow} />
    </SkyCanvas>
  );
}

/** The words, as big as fits. Very long ones are cut. */
function drawBanner(g, w, h, text = '') {
  g.fillStyle = '#fff';
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#2557d6';
  g.fillRect(0, 0, w, 14);
  g.fillRect(0, h - 14, w, 14);
  const fits = (words, px) => {
    g.font = `600 ${px}px "Fraunces Variable", Georgia, serif`;
    return g.measureText(words).width <= w - 136;
  };
  let px = 116;
  while (!fits(text, px) && px > 64) px -= 4;
  let words = text;
  while (!fits(words, px)) words = `${words.slice(0, -2).trimEnd()}…`;
  g.fillStyle = '#161c26';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(words, w / 2, h / 2 + 6);
}

function build() {
  const M = makeMaterials();
  const root = new THREE.Group();
  const plane = aeroplane(M);
  const map = canvasTexture(1536, 240, drawBanner);
  const flag = new THREE.Mesh(
    new THREE.PlaneGeometry(W, H, 48, 1),
    new THREE.MeshBasicMaterial({ map, side: THREE.DoubleSide, toneMapped: false }),
  );
  const ropes = new THREE.LineSegments(
    new THREE.BufferGeometry().setAttribute(
      'position',
      new THREE.BufferAttribute(new Float32Array(12), 3),
    ),
    new THREE.LineBasicMaterial({ color: '#5b6c93' }),
  );
  flag.frustumCulled = false; // their points move every frame
  ropes.frustumCulled = false;
  const flat = flag.geometry.attributes.position.array.slice();
  const clouds = CLOUDS.map((c) => cloud(M, ...c));
  root.add(plane, flag, ropes, ...clouds);
  return { root, plane, map, flag, flat, ropes, clouds };
}

function Plane({ text, narrow }) {
  const world = useMemo(build, []);
  useEffect(() => () => freeWorld(world.root, { extra: [world.map] }), [world]);
  useEffect(() => {
    world.map.redraw(text);
    redrawWhenFontsReady(() => world.map.redraw(text));
  }, [text, world]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const size = narrow ? 0.76 : 1;
    state.camera.position.set(0, 0.2, 8.6);
    state.camera.lookAt(0, 0, 0);

    const flyIn = (1 - easeOut(clamp(t / 1.8, 0, 1))) * -12;
    const x = (narrow ? 2.35 : 4.6) + flyIn + Math.sin(t * 0.5) * 0.15;
    const y = (narrow ? -0.35 : 0) + Math.sin(t * 0.9) * 0.1;
    world.plane.position.set(x, y, 0);
    world.plane.rotation.set(0.35 + Math.sin(t) * 0.08, -0.12, 0.05 + Math.sin(t * 0.9 + 1) * 0.03);
    world.plane.scale.setScalar(1.25 * size);

    // The banner waves more the further it is from the plane.
    const left = x - (W + 1.65) * size;
    const wave = (u) => Math.sin(u * 7 + t * 3.2) * 0.09 * (1.15 - u) * size;
    const { position } = world.flag.geometry.attributes;
    for (let i = 0; i < position.count; i++) {
      const u = world.flat[i * 3] / W + 0.5;
      position.setXYZ(
        i,
        left + u * W * size,
        y + world.flat[i * 3 + 1] * size + wave(u),
        Math.cos(u * 7 + t * 3.2) * 0.12 * (1.1 - u),
      );
    }
    position.needsUpdate = true;

    const end = left + W * size;
    const tail = x - 0.72 * size;
    const rope = world.ropes.geometry.attributes.position;
    rope.setXYZ(0, end, y + (H / 2) * size + wave(1), 0);
    rope.setXYZ(1, tail, y, 0);
    rope.setXYZ(2, end, y - (H / 2) * size + wave(1), 0);
    rope.setXYZ(3, tail, y, 0);
    rope.needsUpdate = true;

    world.clouds.forEach((c, i) => {
      c.position.x = c.userData.x + Math.sin(t * 0.12 + i * 1.7) * 0.8;
    });
  });
  return <primitive object={world.root} />;
}
