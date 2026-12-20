import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import {
  canvasTexture,
  clamp,
  coinMaterials,
  easeOut,
  glowTexture,
  lerp,
  makeCoin,
  redrawWhenFontsReady,
} from '../../landing/three/assets.js';
import { useRoomEnvironment } from '../../landing/three/useRoomEnvironment.js';

const R = 2.15; // radius of the big split coin
const DEPTH = 0.34;
const ORBIT = 11;
const SPARKS = 320;
// How far apart the two halves sit, per page. Signup opens the coin wider; the welcome
// steps close it ("settled").
// snap: the halves click shut when login or signup succeeds.
const GAP = { login: 0.22, signup: 0.62, other: 0.38, settle: 0.02, snap: 0 };

/**
 * Auth brand panel 3D: the Splitzy logo as a real metal coin cut in two (blue and teal),
 * which breathes apart and back together ("split, then settle"). Small ₹ coins orbit it,
 * sparkles drift up, everything leans toward the mouse, and coins flip when you point at
 * them. Switching to Sign up opens the coin wider and gives it a turn.
 */
export default function AuthScene({ mode = 'login', onReady }) {
  return (
    <Canvas
      aria-hidden="true"
      dpr={[1, 1.75]}
      camera={{ fov: 35, position: [0, 0, 16], near: 0.1, far: 120 }}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      style={{ position: 'absolute', inset: 0 }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.1;
        requestAnimationFrame(() => onReady?.());
      }}
    >
      <Scene mode={mode} />
    </Canvas>
  );
}

/** A half coin: a semicircle with a bevelled edge. `lower` makes the bottom half. */
function halfCoinGeometry(lower) {
  const s = new THREE.Shape();
  s.moveTo(R, 0);
  s.absarc(0, 0, R, lower ? Math.PI * 2 : 0, Math.PI, lower);
  s.lineTo(R, 0);
  const g = new THREE.ExtrudeGeometry(s, {
    depth: DEPTH,
    bevelEnabled: true,
    bevelThickness: 0.07,
    bevelSize: 0.07,
    bevelSegments: 5,
    curveSegments: 96,
  });
  g.translate(0, 0, -DEPTH / 2);
  g.computeVertexNormals();
  return g;
}

/** Face texture: a soft radial sheen plus a fine engraved ring, in world units (-R..R). */
function faceTexture(stops) {
  const t = canvasTexture(512, 512, (g, w) => {
    const r = g.createRadialGradient(170, 150, 10, 256, 256, 330);
    stops.forEach((c, i) => r.addColorStop(i / (stops.length - 1), c));
    g.fillStyle = r;
    g.fillRect(0, 0, w, w);
    g.strokeStyle = 'rgba(255,255,255,.35)';
    g.lineWidth = 6;
    g.beginPath();
    g.arc(256, 256, 214, 0, 7);
    g.stroke();
    g.strokeStyle = 'rgba(0,0,0,.18)';
    g.lineWidth = 3;
    g.beginPath();
    g.arc(256, 256, 200, 0, 7);
    g.stroke();
  });
  // Extrude caps use shape coordinates as UVs, so map -R..R onto the texture.
  t.repeat.set(1 / (2 * R), 1 / (2 * R));
  t.offset.set(0.5, 0.5);
  return t;
}

function Scene({ mode }) {
  useRoomEnvironment();
  const { camera, gl, size } = useThree();
  const rig = useRef();
  const coin = useRef();
  const blueHalf = useRef();
  const tealHalf = useRef();
  const halo = useRef();
  const sparks = useRef();
  const mouse = useRef({ x: 0, y: 0, sx: 0, sy: 0 });
  const st = useRef({ gap: 0.9, turn: 0, turnTarget: 0, pop: 0, popTarget: 0, mode });

  // A new page (login ↔ signup) gives the coin a half turn.
  useEffect(() => {
    if (mode === 'snap') {
      st.current.clicked = false;
    } else if (st.current.mode !== mode) st.current.turnTarget += Math.PI;
    st.current.mode = mode;
  }, [mode]);

  const built = useMemo(() => {
    const small = window.innerWidth < 1100;
    const gold = coinMaterials('gold');
    const blue = coinMaterials('blue');
    const blueFace = faceTexture(['#c9d8ff', '#6f97ff', '#2f5fe6', '#16368a']);
    const tealFace = faceTexture(['#d6fff7', '#5eead4', '#14b8a6', '#0b5f56']);
    const blueMat = new THREE.MeshPhysicalMaterial({
      map: blueFace,
      metalness: 0.75,
      roughness: 0.22,
      clearcoat: 1,
      clearcoatRoughness: 0.08,
      envMapIntensity: 1.6,
    });
    const tealMat = new THREE.MeshPhysicalMaterial({
      map: tealFace,
      metalness: 0.7,
      roughness: 0.22,
      clearcoat: 1,
      clearcoatRoughness: 0.08,
      envMapIntensity: 1.6,
    });
    const count = small ? 8 : ORBIT;
    const orbit = Array.from({ length: count }, (_, i) => {
      const c = makeCoin(i % 3 === 1 ? blue : gold);
      c.scale.setScalar(0.32 + ((i * 7) % 5) * 0.045);
      c.userData.o = {
        a: (i / count) * Math.PI * 2,
        r: 3.6 + ((i * 3) % 4) * 0.32,
        sp: 0.16 + ((i * 5) % 3) * 0.035,
        ph: i * 1.9,
        spin: 0.5 + (i % 3) * 0.35,
        flip: 0,
        cur: 0,
      };
      return c;
    });
    const n = small ? 180 : SPARKS;
    const pos = new Float32Array(n * 3);
    const speed = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 22;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 16;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 8 - 2;
      speed[i] = 0.25 + Math.random() * 0.7;
    }
    const sparkGeo = new THREE.BufferGeometry();
    sparkGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    return {
      gold,
      blue,
      blueMat,
      tealMat,
      blueFace,
      tealFace,
      upper: halfCoinGeometry(false),
      lower: halfCoinGeometry(true),
      orbit,
      sparkGeo,
      speed,
      n,
      glow: glowTexture(),
    };
  }, []);

  useEffect(() => {
    redrawWhenFontsReady(() => {
      built.gold.redraw();
      built.blue.redraw();
    });
  }, [built]);

  // Free GPU memory when leaving the page.
  useEffect(
    () => () => {
      [...built.gold.textures, ...built.blue.textures, built.blueFace, built.tealFace, built.glow]
        .filter(Boolean)
        .forEach((t) => t.dispose());
      [...built.gold.list, ...built.blue.list, built.blueMat, built.tealMat].forEach((m) =>
        m.dispose(),
      );
      [built.upper, built.lower, built.sparkGeo].forEach((g) => g.dispose());
    },
    [built],
  );

  // Pointer: lean toward it, pop the halves apart over the big coin, flip small coins.
  useEffect(() => {
    const ray = new THREE.Raycaster();
    const v2 = new THREE.Vector2();
    const onMove = (e) => {
      const q = gl.domElement.getBoundingClientRect();
      mouse.current.x = ((e.clientX - q.left) / q.width) * 2 - 1;
      mouse.current.y = -((e.clientY - q.top) / q.height) * 2 + 1;
      if (e.pointerType !== 'mouse') return;
      const inside = Math.abs(mouse.current.x) <= 1 && Math.abs(mouse.current.y) <= 1;
      if (!inside) {
        st.current.popTarget = 0;
        return;
      }
      ray.setFromCamera(v2.set(mouse.current.x, mouse.current.y), camera);
      st.current.popTarget = ray.intersectObjects([blueHalf.current, tealHalf.current]).length
        ? 1
        : 0;
      const hit = ray.intersectObjects(built.orbit.map((c) => c.userData.mesh));
      if (hit.length) {
        const u = hit[0].object.parent.userData.o;
        if (Math.abs(u.flip - u.cur) < 0.5) u.flip += Math.PI * 2;
      }
    };
    window.addEventListener('pointermove', onMove);
    return () => window.removeEventListener('pointermove', onMove);
  }, [gl, camera, built]);

  const t0 = useRef(null);
  const visH = 2 * Math.tan(THREE.MathUtils.degToRad(35 / 2)) * 16;
  const visW = visH * (size.width / size.height);
  // Sit the coin a little right of centre and below the headline; smaller on narrow panels.
  const fit = clamp(visW / 12, 0.6, 0.92);
  const cx = visW * 0.2;
  const cy = -visH * 0.17;

  useFrame((state, dt) => {
    if (!rig.current) return;
    if (t0.current === null) t0.current = state.clock.elapsedTime;
    const t = state.clock.elapsedTime - t0.current;
    const s = st.current;
    const intro = easeOut(clamp((t - 0.2) / 2, 0, 1));
    const m = mouse.current;
    m.sx = lerp(m.sx, clamp(m.x, -1, 1), 0.05);
    m.sy = lerp(m.sy, clamp(m.y, -1, 1), 0.05);
    const k = 1 - Math.pow(0.001, dt); // frame-rate independent easing
    // Never step past the target (on a slow frame k * n could be > 1 and the coin would fly off).
    const step = (n) => Math.min(1, k * n);

    // Split, then settle: the halves breathe apart and back together.
    const breathe = (Math.sin(t * 1.1) + 1) / 2;
    s.pop = lerp(s.pop, s.popTarget, step(2.5));
    const snap = s.mode === 'snap';
    const calm = snap ? 0 : s.mode === 'settle' ? 0.2 : 1;
    const target = (GAP[s.mode] ?? GAP.other) + breathe * 0.18 * calm + (snap ? 0 : s.pop * 0.5);
    s.gap = lerp(s.gap, lerp(3.2, target, intro), step(snap ? 7 : 2));
    // When the halves meet, a quick "click": the coin swells a little and settles back.
    if (snap && !s.clicked && s.gap < 0.03) {
      s.clicked = true;
      s.clickAt = t;
    }
    const click = s.clicked ? Math.exp(-(t - s.clickAt) * 6) * Math.sin((t - s.clickAt) * 18) : 0;
    s.turn = lerp(s.turn, s.turnTarget, step(1.6));
    const d = s.gap / 2;
    // The cut runs bottom-left → top-right, so the halves move along the other diagonal.
    blueHalf.current.position.set(-d * 0.707, d * 0.707, 0);
    tealHalf.current.position.set(d * 0.707, -d * 0.707, 0);

    rig.current.position.set(cx, cy + lerp(-4, 0, intro), 0);
    rig.current.scale.setScalar(fit * (1 + click * 0.08));
    coin.current.rotation.set(
      -m.sy * 0.35 + Math.sin(t * 0.7) * 0.08,
      m.sx * 0.55 + Math.sin(t * 0.45) * 0.35 + s.turn + lerp(-2.2, 0, intro),
      Math.PI / 4 + Math.sin(t * 0.5) * 0.04,
    );
    coin.current.position.y = Math.sin(t * 1.2) * 0.14;

    built.orbit.forEach((c) => {
      const o = c.userData.o;
      o.cur = lerp(o.cur, o.flip, 0.07);
      const a = o.a + t * o.sp + (1 - intro) * 3;
      const r = o.r * lerp(2.2, 1, intro);
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      c.position.set(x, Math.sin(a) * r * 0.32 + Math.sin(t + o.ph) * 0.22, z * 0.6);
      c.rotation.set(0.3 + Math.sin(t * 0.7 + o.ph) * 0.4, t * o.spin + o.cur, 0.2);
    });

    const pa = built.sparkGeo.attributes.position.array;
    for (let i = 0; i < built.n; i++) {
      pa[i * 3 + 1] += built.speed[i] * 0.006;
      if (pa[i * 3 + 1] > 8) pa[i * 3 + 1] = -8;
    }
    built.sparkGeo.attributes.position.needsUpdate = true;
    if (sparks.current) sparks.current.rotation.y = m.sx * 0.08;
    if (halo.current) halo.current.material.opacity = (0.42 + Math.sin(t * 1.3) * 0.08) * intro;

    state.camera.position.x = m.sx * 0.6;
    state.camera.position.y = m.sy * 0.4;
    state.camera.lookAt(0, 0, 0);
  });

  return (
    <>
      <ambientLight color={0x9fb6ff} intensity={0.3 * Math.PI} />
      <directionalLight position={[5, 7, 9]} intensity={1.5 * Math.PI} />
      <pointLight color={0x5b86ff} position={[-5, 3, 2]} intensity={7 * Math.PI} decay={0} />
      <pointLight color={0x2dd4bf} position={[5, -4, 3]} intensity={4 * Math.PI} decay={0} />
      <pointLight color={0xffc773} position={[0, 6, -4]} intensity={2 * Math.PI} decay={0} />

      <group ref={rig}>
        <sprite ref={halo} position-z={-2.5} scale={12}>
          <spriteMaterial
            map={built.glow}
            color={0x3d6dff}
            transparent
            opacity={0}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </sprite>
        <group ref={coin}>
          <mesh ref={blueHalf} geometry={built.upper} material={built.blueMat} />
          <mesh ref={tealHalf} geometry={built.lower} material={built.tealMat} />
        </group>
        {built.orbit.map((c, i) => (
          <primitive key={i} object={c} />
        ))}
      </group>

      <points ref={sparks} geometry={built.sparkGeo}>
        <pointsMaterial
          color={0xcfe0ff}
          size={0.05}
          transparent
          opacity={0.75}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>
    </>
  );
}
