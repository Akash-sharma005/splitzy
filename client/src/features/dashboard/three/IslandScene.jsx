import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { clamp, easeOut, lerp, redrawWhenFontsReady } from '../../landing/three/assets.js';
import { useRoomEnvironment } from '../../landing/three/useRoomEnvironment.js';
import { buildWorld } from './islands.js';

// Where each island sits: [x, y, z]. On a wide screen in a row, on a phone in a triangle.
const WIDE = {
  at: [
    [-3.75, 0.1, 0.4],
    [0, 0.2, -0.7],
    [3.75, -0.05, 0.55],
  ],
  size: 1,
  lookAt: 1.25,
  distance: (aspect) => Math.max(12.5, 29 / aspect),
};
const COMPACT = {
  ...WIDE,
  at: [
    [-0.7, 0.25, 0.4],
    [2.75, 0.35, -0.7],
    [6.1, 0.15, 0.5],
  ],
  size: 0.86,
  lookAt: 0.55,
  distance: (aspect) => Math.max(12.9, 32 / aspect),
};
const NARROW = {
  at: [
    [-1.22, -0.45, 1.1],
    [0.15, 1.1, -1.2],
    [1.25, -0.7, 1.1],
  ],
  size: 0.6,
  lookAt: 0.38,
  distance: (aspect) => Math.max(14.5, 8.6 / aspect),
};
// The coin above each island: [x offset, height].
const COINS = { trip: [0, 2.75], flat: [-0.8, 2.35], food: [0, 2.6] };

/**
 * Dashboard 3D: three islands floating in the sky, one per entry in `kinds`
 * ('trip', 'flat' or 'food'). They bob, rise when
 * pointed at (`hover` = 0, 1 or 2), and the world turns a little toward the mouse.
 * `pins` is a ref to three elements that are kept in front of their island.
 */
export default function IslandScene({ kinds, hover, pins, paused, onReady, compact }) {
  return (
    <Canvas
      aria-hidden="true"
      shadows="percentage"
      dpr={[1, 1.75]}
      frameloop={paused ? 'never' : 'always'}
      camera={{ fov: 30, near: 0.1, far: 80, position: [0, 4, 14] }}
      gl={{ antialias: true, alpha: true }}
      style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
      onCreated={({ gl }) => {
        gl.toneMappingExposure = 1.22;
        requestAnimationFrame(() => onReady?.());
      }}
    >
      <World compact={compact} kinds={kinds} hover={hover} pins={pins} />
    </Canvas>
  );
}

function World({ kinds, hover, pins, compact }) {
  useRoomEnvironment();
  const { scene, size } = useThree();
  const root = useRef();
  const mouse = useRef({ x: 0, y: 0, sx: 0, sy: 0 });
  const lift = useRef([0, 0, 0]);
  const start = useRef(null);
  const point = useMemo(() => new THREE.Vector3(), []);
  const world = useMemo(() => buildWorld(kinds), [kinds]);
  const layout = size.width < 700 ? NARROW : compact ? COMPACT : WIDE;

  useEffect(() => {
    // Reflections only on the gold coins; the islands keep their own flat colours.
    world.gold.list.forEach((m) => {
      m.envMap = scene.environment;
      m.needsUpdate = true;
    });
    scene.environment = null;
    redrawWhenFontsReady(() => world.gold.redraw());
    return () => world.dispose();
  }, [world, scene]);

  useEffect(() => {
    const onMove = (e) => {
      if (e.pointerType !== 'mouse') return;
      mouse.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      mouse.current.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener('pointermove', onMove);
    return () => window.removeEventListener('pointermove', onMove);
  }, []);

  useFrame((state, dt) => {
    start.current ??= state.clock.elapsedTime;
    const t = state.clock.elapsedTime - start.current;
    const m = mouse.current;
    const ease = 1 - Math.pow(0.02, Math.min(dt, 0.1)); // same speed at any frame rate
    m.sx = lerp(m.sx, m.x, ease);
    m.sy = lerp(m.sy, m.y, ease);

    const { camera } = state;
    const distance = layout.distance(size.width / size.height);
    camera.position.set(m.sx * 1.6, 4.3 - m.sy * 0.6, distance);
    camera.lookAt(0, layout.lookAt, 0);
    root.current.rotation.y = m.sx * 0.12 + Math.sin(t * 0.25) * 0.05;
    root.current.updateMatrixWorld();

    world.islands.forEach((island, i) => {
      const [x, y, z] = layout.at[i];
      const up = (lift.current[i] = lerp(lift.current[i], hover === i ? 1 : 0, ease * 1.6));
      const sunk = (1 - easeOut(clamp((t - 0.15 * i) / 1.1, 0, 1))) * 5; // they rise into view
      island.position.set(x, y + Math.sin(t * 0.9 + i * 2) * 0.09 - sunk + up * 0.35, z);
      island.scale.setScalar(layout.size * (1 + up * 0.07));

      const coin = world.coins[i];
      const [dx, height] = COINS[kinds[i]];
      coin.visible = !(layout === NARROW && i === 1); // it would sit behind the heading
      coin.scale.setScalar(0.36 * layout.size);
      coin.position.set(
        x + dx * layout.size,
        y + height * layout.size + Math.sin(t * 1.4 + i) * 0.1 - sunk + up * 0.5,
        z,
      );
      coin.rotation.y = t * 0.9 + up * Math.PI * 2 + i;

      const pin = pins.current?.[i];
      if (pin) {
        point.copy(island.position);
        point.y -= 0.35 * layout.size;
        point.z += 1.75 * layout.size;
        point.applyMatrix4(root.current.matrixWorld).project(camera);
        const px = ((point.x + 1) / 2) * size.width;
        const py = ((1 - point.y) / 2) * size.height;
        pin.style.transform = `translate(${px.toFixed(1)}px, ${py.toFixed(1)}px)`;
      }
    });

    world.crowns.forEach((c, i) => (c.rotation.z = Math.sin(t * 1.2 + i) * 0.06));
    world.boats.forEach((b) => (b.rotation.y = t * 0.5));
    const a = t * 0.35 + 2.1;
    // On a phone it flies lower and further back, so it never crosses the heading.
    const [planeY, planeZ] = layout === NARROW ? [0.4, -4] : [3.3, -1];
    world.plane.position.set(
      Math.cos(a) * 5.4,
      planeY + Math.sin(a * 2) * 0.3,
      Math.sin(a) * 2.6 + planeZ,
    );
    world.plane.rotation.set(0.25, -a - Math.PI / 2, 0);
    world.clouds.forEach((c, i) => {
      c.position.x = c.userData.x + Math.sin(t * 0.12 + i * 1.7) * 0.7;
    });
  });

  return (
    <>
      <hemisphereLight args={['#eaf3ff', '#b9a6d8', 1.5]} />
      <directionalLight
        position={[5, 9, 6]}
        intensity={2.6}
        color="#fff1d6"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-7}
        shadow-camera-right={7}
        shadow-camera-top={7}
        shadow-camera-bottom={-6}
        shadow-bias={-0.0008}
        shadow-normalBias={0.03}
      />
      <directionalLight position={[-6, 3, -4]} intensity={0.7} color="#9fc0ff" />
      <group ref={root}>
        <primitive object={world.root} />
      </group>
    </>
  );
}
