import { useEffect, useMemo } from 'react';
import { useThree } from '@react-three/fiber';
import { freeWorld } from '../../features/dashboard/three/islands.js';
import { redrawWhenFontsReady } from '../../features/landing/three/assets.js';
import { useRoomEnvironment } from '../../features/landing/three/useRoomEnvironment.js';

/**
 * Builds a scene once and frees it when it goes. `build()` returns { root } and, if there are
 * coins, { gold, coins }; `maps` are its drawn textures.
 */
export function useWorld(build) {
  useRoomEnvironment();
  const scene = useThree((s) => s.scene);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- a new `key` builds it again
  const world = useMemo(build, []);
  useEffect(() => {
    const { root, gold, coins = [], maps = [] } = world;
    gold?.list.forEach((m) => {
      m.envMap = scene.environment; // only the coins mirror the room
      m.needsUpdate = true;
    });
    scene.environment = null;
    if (gold) redrawWhenFontsReady(() => gold.redraw());
    return () =>
      freeWorld(root, {
        keep: coins[0]?.userData.mesh.geometry, // shared with the homepage
        extra: [...(gold ? [...gold.list, ...gold.textures] : []), ...maps],
      });
  }, [world, scene]);
  return world;
}
