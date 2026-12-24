import { Suspense, useRef, useState } from 'react';
import ThreeBoundary from '../../features/landing/components/ThreeBoundary.jsx';
import { useOnScreen } from '../../features/landing/lib/motion.js';
import { canUse3D } from '../../features/landing/lib/webgl.js';

/**
 * A lazy 3D `scene`, each with its own backdrop: `look` is beach, home, street, table, train,
 * phones, badge, door, post or jars. Fills its (positioned) parent. The `still` picture
 * is shown while it loads, or instead of it without 3D. A `drawing` is a component for only the
 * second case, with the same props as the scene. Decorative: say the same in text nearby.
 */
export function Sky({ scene, look, still, drawing, paused, onReady, ...props }) {
  const Scene = scene;
  const Drawing = drawing;
  const box = useRef(null);
  const onScreen = useOnScreen(box);
  const [use3D] = useState(canUse3D);
  const [ready, setReady] = useState(false);
  return (
    <div ref={box} className={`gr-sky look-${look}`} aria-hidden="true">
      {!ready && still && (
        <div className="gr-still">
          <img src={still} alt="" />
        </div>
      )}
      {!use3D && Drawing && (
        <div className="gr-still">
          <Drawing {...props} />
        </div>
      )}
      {use3D && (
        <ThreeBoundary>
          <Suspense fallback={null}>
            <Scene
              paused={paused || !onScreen}
              onReady={() => {
                setReady(true);
                onReady?.();
              }}
              {...props}
            />
          </Suspense>
        </ThreeBoundary>
      )}
    </div>
  );
}
