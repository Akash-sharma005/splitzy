import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import {
  clamp,
  coinMaterials,
  easeOut,
  glowTexture,
  lerp,
  makeCoin,
  phoneScreenTexture,
  redrawWhenFontsReady,
  roundedRectGeometry,
} from './assets.js';
import { useRoomEnvironment } from './useRoomEnvironment.js';

const PW = 3;
const PH = 6.2;
const PD = 0.34;
const ORBIT = 14;
const FREE = [
  [-9.6, 5.4, -6, 0.7],
  [-2.2, -6, -5, 0.55],
  [9.4, 5.6, -4, 0.7],
  [2, 6.4, -8, 0.6],
  [10.5, -4.8, -3, 0.8],
  [-12, -4.5, -9, 0.9],
];
const SPARKS = 420;

/**
 * Hero 3D: a glossy phone showing the live Splitzy screen, ringed by gold and blue ₹ coins,
 * with drifting sparkles. Follows the mouse, flips coins you point at, rises in on load and
 * drifts away as you scroll. `stageRef` is the hero's right column the phone sits over.
 */
export default function HeroScene({ heroRef, stageRef, active = true, onReady }) {
  return (
    <Canvas
      id="x-gl"
      aria-hidden="true"
      frameloop={active ? 'always' : 'never'}
      dpr={[1, 1.75]}
      camera={{ fov: 35, position: [0, 0, 16], near: 0.1, far: 120 }}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.05;
        requestAnimationFrame(() => onReady?.());
      }}
    >
      <Scene heroRef={heroRef} stageRef={stageRef} />
    </Canvas>
  );
}

function Scene({ heroRef, stageRef }) {
  useRoomEnvironment();
  const { camera, size, gl } = useThree();
  const rig = useRef();
  const phone = useRef();
  const halo = useRef();
  const base = useRef({ x: 0, y: 0, s: 1 });
  const mouse = useRef({ x: -9, y: -9, sx: 0, sy: 0 });
  const visible = useRef(true);

  const built = useMemo(() => {
    const gold = coinMaterials('gold');
    const blue = coinMaterials('blue');
    const screen = phoneScreenTexture();
    const glow = glowTexture();
    // Phones get fewer coins and sparkles.
    const small = window.innerWidth < 760;
    const orbitCount = small ? 9 : ORBIT;
    const sparkCount = small ? 200 : SPARKS;
    const orbit = Array.from({ length: orbitCount }, (_, i) => {
      const c = makeCoin(i % 4 === 1 ? blue : gold);
      c.scale.setScalar(0.42 + ((i * 7) % 5) * 0.05);
      c.userData.o = {
        a: (i / orbitCount) * Math.PI * 2,
        r: 3.5 + ((i * 3) % 4) * 0.35,
        sp: 0.18 + ((i * 5) % 3) * 0.03,
        ph: i * 1.7,
        spin: 0.5 + (i % 3) * 0.3,
        flip: 0,
        cur: 0,
      };
      return c;
    });
    const free = (small ? FREE.slice(0, 3) : FREE).map(([x, y, z, s], i) => {
      const c = makeCoin(i % 2 ? blue : gold);
      c.scale.setScalar(s);
      c.userData.f = { x, y, z, ph: i * 2.1, spin: 0.3 + i * 0.08, flip: 0, cur: 0 };
      return c;
    });
    const pos = new Float32Array(sparkCount * 3);
    const speed = new Float32Array(sparkCount);
    for (let i = 0; i < sparkCount; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 30;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 18;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 10 - 3;
      speed[i] = 0.2 + Math.random() * 0.6;
    }
    const sparkGeo = new THREE.BufferGeometry();
    sparkGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    return {
      gold,
      blue,
      screen,
      glow,
      orbit,
      free,
      coins: [...orbit, ...free],
      sparkGeo,
      speed,
      sparkCount,
      body: new RoundedBoxGeometry(PW, PH, PD, 8, 0.44),
      bezel: roundedRectGeometry(PW - 0.08, PH - 0.08, 0.4),
      screenGeo: roundedRectGeometry(PW - 0.26, PH - 0.26, 0.32),
      island: roundedRectGeometry(0.82, 0.24, 0.12),
    };
  }, []);

  // Fonts may load after the first draw.
  useEffect(() => {
    redrawWhenFontsReady(() => {
      built.gold.redraw();
      built.blue.redraw();
    });
  }, [built]);

  // Free GPU memory when leaving the page.
  useEffect(
    () => () => {
      [...built.gold.textures, ...built.blue.textures, built.screen, built.glow].forEach((t) =>
        t.dispose(),
      );
      [...built.gold.list, ...built.blue.list].forEach((m) => m.dispose());
      [built.sparkGeo, built.body, built.bezel, built.screenGeo, built.island].forEach((g) =>
        g.dispose(),
      );
    },
    [built],
  );

  // Put the phone over the hero's right column, sized to it.
  useEffect(() => {
    const hero = heroRef.current;
    const stage = stageRef.current;
    if (!hero || !stage) return;
    const hr = hero.getBoundingClientRect();
    const q = stage.getBoundingClientRect();
    camera.updateMatrixWorld();
    const nx = ((q.left + q.width / 2 - hr.left) / hr.width) * 2 - 1;
    const ny = -((q.top + q.height / 2 - hr.top) / hr.height) * 2 + 1;
    const v = new THREE.Vector3(nx, ny, 0.5).unproject(camera).sub(camera.position).normalize();
    const d = -camera.position.z / v.z;
    const visH = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z;
    base.current = {
      x: camera.position.x + v.x * d,
      y: camera.position.y + v.y * d,
      s: clamp(((q.height / hr.height) * visH * 0.78) / PH, 0.45, 1.25),
    };
  }, [size, camera, heroRef, stageRef]);

  // Mouse: tilt the phone, and flip any coin the pointer touches.
  useEffect(() => {
    const ray = new THREE.Raycaster();
    const v2 = new THREE.Vector2();
    const onMove = (e) => {
      const q = gl.domElement.getBoundingClientRect();
      mouse.current.x = ((e.clientX - q.left) / q.width) * 2 - 1;
      mouse.current.y = -((e.clientY - q.top) / q.height) * 2 + 1;
      if (!visible.current || e.pointerType !== 'mouse') return;
      ray.setFromCamera(v2.set(mouse.current.x, mouse.current.y), camera);
      const hit = ray.intersectObjects(built.coins.map((c) => c.userData.mesh));
      if (hit.length) {
        const u = hit[0].object.parent.userData.o || hit[0].object.parent.userData.f;
        if (Math.abs(u.flip - u.cur) < 0.5) u.flip += Math.PI * 2;
      }
    };
    window.addEventListener('pointermove', onMove);
    return () => window.removeEventListener('pointermove', onMove);
  }, [gl, camera, built]);

  const t0 = useRef(null);
  const lastScreen = useRef(-1);

  useFrame((state) => {
    const hero = heroRef.current;
    if (!hero || !rig.current) return;
    const hr = hero.getBoundingClientRect();
    visible.current = hr.bottom > 0;
    if (!visible.current) return;
    if (t0.current === null) t0.current = state.clock.elapsedTime;
    const t = state.clock.elapsedTime - t0.current;
    const p = clamp(-hr.top / hr.height, 0, 1);
    const intro = easeOut(clamp((t - 0.5) / 2.2, 0, 1));
    const m = mouse.current;
    m.sx = lerp(m.sx, clamp(m.x, -1, 1), 0.05);
    m.sy = lerp(m.sy, clamp(m.y, -1, 1), 0.05);
    const b = base.current;

    rig.current.position.set(b.x, b.y + lerp(-7, 0, intro) + p * 2.5, 0);
    rig.current.scale.setScalar(b.s);
    phone.current.rotation.set(
      0.12 - m.sy * 0.18 + p * 0.5 + Math.sin(t * 0.8) * 0.03,
      lerp(-2.4, -0.38, intro) + m.sx * 0.45 + p * 1.4,
      lerp(-0.4, 0.05, intro) + Math.sin(t * 0.6) * 0.03,
    );
    phone.current.position.y = Math.sin(t * 1.1) * 0.12;

    const frame = Math.floor(t * 30);
    if (frame !== lastScreen.current) {
      lastScreen.current = frame;
      built.screen.redraw(t * 1000);
    }

    built.coins.forEach((c) => {
      const o = c.userData.o;
      const f = c.userData.f;
      const u = o || f;
      u.cur = lerp(u.cur, u.flip, 0.07);
      if (o) {
        const a = o.a + t * o.sp + (1 - intro) * 4;
        const r = o.r * lerp(2.6, 1, intro) * (1 + p * 1.2);
        const x = Math.cos(a) * r;
        const z = Math.sin(a) * r;
        c.position.set(
          x * Math.cos(0.38),
          x * Math.sin(0.38) + Math.sin(t + o.ph) * 0.25 + (z > 0 ? -0.3 : 0.3),
          z,
        );
        c.rotation.set(
          0.3 + Math.sin(t * 0.7 + o.ph) * 0.4,
          t * o.spin + u.cur,
          Math.cos(t * 0.5 + o.ph) * 0.3,
        );
      } else {
        c.position.set(
          f.x * lerp(1.6, 1, intro) + Math.sin(t * 0.5 + f.ph) * 0.3,
          f.y + Math.cos(t * 0.6 + f.ph) * 0.35 + p * 4,
          f.z,
        );
        c.rotation.set(Math.sin(t * 0.4 + f.ph) * 0.5 + 0.3, t * f.spin + u.cur, 0.2);
      }
    });

    const pa = built.sparkGeo.attributes.position.array;
    for (let i = 0; i < built.sparkCount; i++) {
      pa[i * 3 + 1] += built.speed[i] * 0.006;
      if (pa[i * 3 + 1] > 9) pa[i * 3 + 1] = -9;
    }
    built.sparkGeo.attributes.position.needsUpdate = true;
    if (halo.current) halo.current.material.opacity = 0.35 + Math.sin(t * 1.3) * 0.08;

    state.camera.position.x = m.sx * 0.5;
    state.camera.position.y = m.sy * 0.35;
    state.camera.lookAt(0, 0, 0);
    state.gl.domElement.style.opacity = String(clamp(intro * 1.4, 0, 1) * (1 - p * 0.5));
  });

  return (
    <>
      <ambientLight color={0x8fa8ff} intensity={0.25 * Math.PI} />
      <directionalLight position={[5, 7, 9]} intensity={1.6 * Math.PI} />
      <pointLight
        color={0x5b86ff}
        position={[-4, 2, -3]}
        intensity={6 * Math.PI}
        distance={30}
        decay={0}
      />
      <pointLight
        color={0xffb347}
        position={[6, -4, 4]}
        intensity={3 * Math.PI}
        distance={30}
        decay={0}
      />

      <group ref={rig}>
        <group ref={phone}>
          <mesh geometry={built.body}>
            <meshPhysicalMaterial
              color={0x202840}
              metalness={0.85}
              roughness={0.2}
              clearcoat={1}
              clearcoatRoughness={0.06}
              envMapIntensity={1.5}
            />
          </mesh>
          <mesh geometry={built.bezel} position-z={PD / 2 + 0.001}>
            <meshBasicMaterial color={0x05070d} />
          </mesh>
          <mesh geometry={built.screenGeo} position-z={PD / 2 + 0.003}>
            <meshBasicMaterial map={built.screen} toneMapped={false} />
          </mesh>
          <mesh geometry={built.island} position={[0, PH / 2 - 0.36, PD / 2 + 0.005]}>
            <meshBasicMaterial color={0x000000} />
          </mesh>
          <mesh geometry={built.bezel} position-z={PD / 2 + 0.008}>
            <meshPhysicalMaterial
              color={0xffffff}
              metalness={0}
              roughness={0.04}
              transparent
              opacity={0.12}
              envMapIntensity={2.2}
              clearcoat={1}
            />
          </mesh>
          {[
            [PW / 2 + 0.01, 1.3, 0.7],
            [-PW / 2 - 0.01, 1.6, 0.45],
            [-PW / 2 - 0.01, 0.9, 0.45],
          ].map(([x, y, h]) => (
            <mesh key={`${x}${y}`} position={[x, y, 0]}>
              <boxGeometry args={[0.06, h, 0.12]} />
              <meshStandardMaterial color={0x2a3350} metalness={1} roughness={0.25} />
            </mesh>
          ))}
        </group>
        <sprite ref={halo} position-z={-2} scale={11}>
          <spriteMaterial
            map={built.glow}
            color={0x3d6dff}
            transparent
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            opacity={0.4}
          />
        </sprite>
        {built.orbit.map((c) => (
          <primitive key={c.uuid} object={c} />
        ))}
      </group>
      {built.free.map((c) => (
        <primitive key={c.uuid} object={c} />
      ))}
      <points geometry={built.sparkGeo}>
        <pointsMaterial
          size={0.09}
          map={built.glow}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          color={0xcfe0ff}
          opacity={0.9}
        />
      </points>
    </>
  );
}
