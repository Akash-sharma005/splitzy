import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import {
  clamp,
  coinMaterials,
  easeInOut,
  easeOut,
  lerp,
  makeCoin,
  receiptTexture,
  redrawWhenFontsReady,
  segment,
} from './assets.js';
import { useRoomEnvironment } from './useRoomEnvironment.js';

const RW = 3.3;
const RH = 5.2;
// Akash (bottom), Priya (left), Rahul (right)
const SEATS = [
  { color: 0x2557d6, pos: new THREE.Vector3(0, -2.1, 0.5) },
  { color: 0x0f766e, pos: new THREE.Vector3(-3.4, 1.2, 0) },
  { color: 0xb45309, pos: new THREE.Vector3(3.4, 1.2, 0) },
];
const SETTLED = 0x0f766e;
const tagPos = new THREE.Vector3();

/**
 * 3D version of "Watch a bill split itself": the Toit Brewpub receipt tears into three strips,
 * the strips turn into gold coins, the coins fly to Akash, Priya and Rahul, then Priya's and
 * Rahul's coins fly to Akash. `progress` (0..1) comes from the pinned section's scroll.
 * `tagEls` holds the three HTML name labels; each frame they are moved over their rings.
 */
export default function StoryScene({ progress, tagEls, active = true, onReady }) {
  return (
    <Canvas
      id="x-gl2"
      aria-hidden="true"
      frameloop={active ? 'always' : 'never'}
      dpr={[1, 1.75]}
      camera={{ fov: 32, position: [0, 0, 17], near: 0.1, far: 100 }}
      gl={{ antialias: true, alpha: true }}
      style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.45;
        requestAnimationFrame(() => onReady?.());
      }}
    >
      <Scene progress={progress} tagEls={tagEls} />
    </Canvas>
  );
}

function Scene({ progress, tagEls }) {
  useRoomEnvironment();
  const { size, camera } = useThree();
  const rig = useRef();
  const target = useRef(progress);
  const smooth = useRef(progress);
  const base = useRef({ x: 0, y: 0, s: 1, wide: true });
  target.current = progress;

  const built = useMemo(() => {
    const paper = receiptTexture();
    const paperMat = new THREE.MeshLambertMaterial({
      map: paper,
      side: THREE.DoubleSide,
      alphaTest: 0.5,
    });
    paperMat.toneMapped = false;
    // The scene lights add up to about 2×, which washed the receipt ink out to pale grey.
    // Halving the paper colour keeps white paper white and makes the printed text readable.
    paperMat.color.setScalar(0.5);
    // Three strips that share one receipt texture, gently curled like real paper.
    const strips = [0, 1, 2].map((i) => {
      const g = new THREE.PlaneGeometry(RW / 3, RH, 10, 30);
      const p = g.attributes.position;
      const uv = g.attributes.uv;
      for (let k = 0; k < p.count; k++) {
        uv.setX(k, (i + uv.getX(k)) / 3);
        const gx = p.getX(k) + ((i - 1) * RW) / 3;
        p.setZ(k, Math.cos(gx * 0.9) * 0.14 + Math.sin(p.getY(k) * 1.3) * 0.05);
      }
      g.translate(((i - 1) * RW) / 3, 0, 0);
      g.computeVertexNormals();
      return new THREE.Mesh(g, paperMat);
    });
    const gold = coinMaterials('gold');
    const coins = [0, 1, 2].map(() => {
      const c = makeCoin(gold);
      c.scale.setScalar(0.001);
      return c;
    });
    const rings = SEATS.map((s) => {
      const m = new THREE.Mesh(
        new THREE.TorusGeometry(1.05, 0.06, 24, 96),
        new THREE.MeshStandardMaterial({
          color: s.color,
          emissive: s.color,
          emissiveIntensity: 0.6,
          metalness: 0.4,
          roughness: 0.3,
        }),
      );
      m.position.copy(s.pos);
      m.scale.setScalar(0.001);
      return m;
    });
    return { paper, paperMat, strips, gold, coins, rings };
  }, []);

  useEffect(() => {
    redrawWhenFontsReady(() => {
      built.paper.redraw();
      built.gold.redraw();
    });
    return () => {
      built.paper.dispose();
      built.paperMat.dispose();
      built.strips.forEach((m) => m.geometry.dispose());
      built.gold.textures.forEach((t) => t.dispose());
      built.gold.list.forEach((m) => m.dispose());
      built.rings.forEach((m) => {
        m.geometry.dispose();
        m.material.dispose();
      });
    };
  }, [built]);

  // Wide screens: the scene sits right of the copy. Narrow: below it, smaller.
  useEffect(() => {
    const wide = size.width >= 1024;
    camera.updateMatrixWorld();
    const v = new THREE.Vector3(wide ? 0.36 : 0, wide ? 0 : -0.47, 0.5)
      .unproject(camera)
      .sub(camera.position)
      .normalize();
    const d = -camera.position.z / v.z;
    base.current = { x: v.x * d, y: v.y * d, s: wide ? 1 : 0.46, wide };
  }, [size, camera]);

  useFrame((state) => {
    if (!rig.current) return;
    const t = state.clock.elapsedTime;
    smooth.current = lerp(smooth.current, target.current, 0.1);
    const q = smooth.current;
    const b = base.current;
    rig.current.position.set(b.x, b.y, 0);
    rig.current.scale.setScalar(b.s);

    // 1 enter, 2 tear into strips, 3 strips → coins, 4 coins to people, 5 pay Akash
    const e1 = easeOut(segment(q, 0, 0.14));
    const e2 = easeInOut(segment(q, 0.16, 0.32));
    const e3 = easeInOut(segment(q, 0.32, 0.44));
    const e4 = easeInOut(segment(q, 0.44, 0.6));
    const e5 = segment(q, 0.64, 0.86);
    // Phones: the whole scene is shrunk to fit the rings, so make the paper bigger to stay readable.
    const paperBoost = b.wide ? 1 : 1.5;

    built.strips.forEach((m, i) => {
      const k = i - 1;
      m.position.set(
        k * e2 * 1.25 * paperBoost,
        lerp(-3, 0, e1) + Math.sin(t * 1.2 + i) * 0.06 + k * k * e2 * 0.2,
        0,
      );
      m.rotation.set(
        lerp(0.5, 0, e1) + e2 * 0.15,
        lerp(-0.35, 0, e1) + k * e2 * 0.35 + e3 * Math.PI,
        k * e2 * -0.12,
      );
      m.scale.setScalar(Math.max(0.001, (1 - e3) * paperBoost));
    });

    built.coins.forEach((c, i) => {
      const k = i - 1;
      const to = SEATS[i].pos;
      let pos = new THREE.Vector3(k * 1.25, 0, 0).lerp(to, e4);
      pos.z += Math.sin(e4 * Math.PI) * 2;
      let s = 0.001 + easeOut(segment(q, 0.36, 0.46)) * 0.85;
      let ry = t * 0.8 + (1 - e3) * 6 + e4 * Math.PI * 2;
      let rx = 0.15;
      if (i > 0 && e5 > 0) {
        const k5 = easeInOut(clamp((e5 - (i - 1) * 0.25) / 0.75, 0, 1));
        const dest = SEATS[0].pos.clone().add(new THREE.Vector3(0, 0.3 * i, 0.12 * i));
        pos = to.clone().lerp(dest, k5);
        pos.y += Math.sin(k5 * Math.PI) * 2.4;
        pos.z += Math.sin(k5 * Math.PI) * 1.5;
        rx = lerp(0.15, 0.6, k5);
        ry = lerp(ry, 0, k5) + k5 * Math.PI * 4;
      }
      if (i === 0 && e5 > 0) {
        const k0 = easeInOut(clamp(e5 * 2, 0, 1));
        rx = lerp(0.15, 0.6, k0);
        ry = lerp(ry, 0, k0);
      }
      if (q > 0.9) pos.y += Math.sin(t * 2 + i * 0.6) * 0.05;
      c.position.copy(pos);
      c.rotation.set(rx, ry, 0);
      c.scale.setScalar(s);
    });

    const k = easeOut(segment(q, 0.42, 0.55));
    const fin = segment(q, 0.86, 0.92) > 0.5;
    built.rings.forEach((r, i) => {
      r.scale.setScalar(Math.max(0.001, k));
      r.rotation.set(Math.PI / 2 - 0.35, 0, t * 0.4);
      const col = fin ? SETTLED : SEATS[i].color;
      r.material.color.setHex(col);
      r.material.emissive.setHex(col);
    });

    state.camera.position.x = Math.sin(t * 0.3) * 0.25;
    state.camera.position.y = 0.4 + Math.cos(t * 0.25) * 0.15;
    state.camera.lookAt(b.x * 0.15, 0, 0);

    // Move the HTML name labels over their rings (Akash's sits to the right of his).
    const on = segment(q, 0.42, 0.55);
    state.camera.updateMatrixWorld();
    rig.current.updateMatrixWorld(true);
    SEATS.forEach((seat, i) => {
      const el = tagEls?.current?.[i];
      if (!el) return;
      tagPos.copy(seat.pos);
      if (!b.wide) tagPos.y -= 1.75;
      else if (i === 0) tagPos.x += 2.5;
      else tagPos.y += 1.55;
      rig.current.localToWorld(tagPos).project(state.camera);
      // Keep the label inside the section on narrow screens.
      const half = el.offsetWidth / 2 + 8;
      const x = clamp(((tagPos.x + 1) / 2) * state.size.width, half, state.size.width - half);
      const y = ((1 - tagPos.y) / 2) * state.size.height;
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%)`;
      el.style.opacity = on.toFixed(3);
    });
  });

  return (
    <>
      <ambientLight intensity={0.35 * Math.PI} />
      <directionalLight position={[-4, 6, 9]} intensity={1.8 * Math.PI} />
      <pointLight
        color={0x7ca2ff}
        position={[5, -3, 6]}
        intensity={2.5 * Math.PI}
        distance={30}
        decay={0}
      />
      <group ref={rig}>
        {built.strips.map((m) => (
          <primitive key={m.uuid} object={m} />
        ))}
        {built.coins.map((c) => (
          <primitive key={c.uuid} object={c} />
        ))}
        {built.rings.map((r) => (
          <primitive key={r.uuid} object={r} />
        ))}
      </group>
    </>
  );
}
