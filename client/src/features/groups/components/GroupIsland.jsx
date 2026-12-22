import { Suspense, lazy, useState } from 'react';
import ThreeBoundary from '../../landing/components/ThreeBoundary.jsx';
import { canUse3D } from '../../landing/lib/webgl.js';
import { islandPicture, typeOf } from '../lib/groupTypes.js';

// three.js is only downloaded when an island is actually shown.
const GroupScene = lazy(() => import('../three/GroupScene.jsx'));

/**
 * A group's floating island in a bright sky. Fills its (positioned) parent. Without 3D, or
 * while it loads, a still picture is shown. Decorative: the name is always in text nearby.
 */
export function GroupIsland({ type, name, people = [], ...framing }) {
  const [use3D] = useState(canUse3D);
  const [ready, setReady] = useState(false);
  const kind = typeOf(type).id;
  return (
    <div className="gr-sky" aria-hidden="true">
      {!ready && (
        <div className="gr-still">
          <img src={islandPicture(kind)} alt="" />
          {!use3D && <b>{name}</b>}
        </div>
      )}
      {use3D && (
        <ThreeBoundary>
          <Suspense fallback={null}>
            <GroupScene
              kind={kind}
              name={name}
              people={people}
              onReady={() => setReady(true)}
              {...framing}
            />
          </Suspense>
        </ThreeBoundary>
      )}
    </div>
  );
}
