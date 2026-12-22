import { Canvas } from '@react-three/fiber';

/** Canvas, light and shadows for a scene in the bright sky. `reach` is how wide shadows go. */
export function SkyCanvas({ paused = false, onReady, fov = 30, reach = 9, children }) {
  return (
    <Canvas
      aria-hidden="true"
      shadows="percentage"
      dpr={[1, 1.75]}
      frameloop={paused ? 'never' : 'always'}
      camera={{ fov, near: 0.1, far: 80, position: [0, 4, 14] }}
      gl={{ antialias: true, alpha: true }}
      // Pop-ups grow while they open; the final size is needed, not the one on screen.
      resize={{ offsetSize: true }}
      style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
      onCreated={({ gl }) => {
        gl.toneMappingExposure = 1.22;
        requestAnimationFrame(() => onReady?.());
      }}
    >
      <hemisphereLight args={['#eaf3ff', '#b9a6d8', 1.5]} />
      <directionalLight
        position={[5, 9, 6]}
        intensity={2.6}
        color="#fff1d6"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-reach}
        shadow-camera-right={reach}
        shadow-camera-top={reach - 2}
        shadow-camera-bottom={3 - reach}
        shadow-bias={-0.0008}
        shadow-normalBias={0.03}
      />
      <directionalLight position={[-6, 3, -4]} intensity={0.7} color="#9fc0ff" />
      {children}
    </Canvas>
  );
}
