import { Suspense, lazy, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../../../components/ui/Button.jsx';
import { Icon } from '../../../components/ui/Icon.jsx';
import { useAuth } from '../../auth/AuthContext.jsx';
import ThreeBoundary from '../../landing/components/ThreeBoundary.jsx';
import { useOnScreen } from '../../landing/lib/motion.js';
import { canUse3D } from '../../landing/lib/webgl.js';
import { firstName, greetingFor } from '../lib/greeting.js';
import { JoinModal } from './JoinModal.jsx';

// three.js is only downloaded when the 3D scene is actually shown.
const IslandScene = lazy(() => import('../three/IslandScene.jsx'));

// Same order as the islands in the 3D scene, left to right.
const ISLANDS = ['Trip', 'Flat', 'Food'];

/** Top of the dashboard for new users: three floating islands, one per kind of group. */
export function IslandHero() {
  const { user } = useAuth();
  const box = useRef(null);
  const pins = useRef([]);
  const onScreen = useOnScreen(box);
  const [use3D] = useState(canUse3D);
  const [ready, setReady] = useState(false);
  const [hover, setHover] = useState(-1);
  const [joining, setJoining] = useState(false);

  // No 3D (reduced motion, data saver, old phone): a still picture of the same islands.
  const still = (
    <picture className="db-still">
      <source media="(max-width: 700px)" srcSet="/images/dashboard/islands-phone.webp" />
      <img src="/images/dashboard/islands.webp" alt="" />
    </picture>
  );

  return (
    <section ref={box} className="db-hero" aria-labelledby="db-title">
      {use3D ? (
        <ThreeBoundary>
          <Suspense fallback={null}>
            <div className={`db-scene ${ready ? 'ready' : ''}`}>
              <IslandScene
                hover={hover}
                pins={pins}
                paused={!onScreen}
                onReady={() => setReady(true)}
              />
            </div>
          </Suspense>
          <div className={`db-pins ${ready ? 'ready' : ''}`}>
            {ISLANDS.map((name, i) => (
              <div key={name} ref={(el) => (pins.current[i] = el)}>
                <Link
                  to="/app/groups"
                  aria-label={`Start a ${name.toLowerCase()} group`}
                  className={hover === i ? 'on' : undefined}
                  onPointerEnter={() => setHover(i)}
                  onPointerLeave={() => setHover(-1)}
                  onFocus={() => setHover(i)}
                  onBlur={() => setHover(-1)}
                >
                  {name}
                </Link>
              </div>
            ))}
          </div>
        </ThreeBoundary>
      ) : (
        still
      )}

      <div className="db-copy">
        <p>
          {greetingFor(new Date().getHours())}, {firstName(user?.name)}
        </p>
        <h1 id="db-title">
          Where’s your <em>first group?</em>
        </h1>
      </div>
      <div className="db-cta">
        <Button to="/app/groups">
          <Icon name="plus" size={20} />
          Create your first group
        </Button>
        <Button variant="frost" onClick={() => setJoining(true)}>
          <Icon name="link" size={20} />
          Join with a link
        </Button>
      </div>
      <JoinModal open={joining} onClose={() => setJoining(false)} />
    </section>
  );
}
