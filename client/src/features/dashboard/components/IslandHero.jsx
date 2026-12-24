import { Suspense, lazy, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Button } from '../../../components/ui/Button.jsx';
import { Icon } from '../../../components/ui/Icon.jsx';
import { useAuth } from '../../auth/AuthContext.jsx';
import { authErrorMessage } from '../../auth/lib/errors.js';
import { useGroups } from '../../groups/hooks.js';
import { TYPES } from '../../groups/lib/groupTypes.js';
import { notArchived } from '../../groups/lib/manage.js';
import { dashboardIslands } from '../../groups/lib/people.js';
import ThreeBoundary from '../../landing/components/ThreeBoundary.jsx';
import { useOnScreen } from '../../landing/lib/motion.js';
import { canUse3D } from '../../landing/lib/webgl.js';
import { signedRupees, toneOf } from '../../../lib/money.js';
import { firstName } from '../../../lib/names.js';
import { greetingFor } from '../lib/greeting.js';
import { JoinModal } from './JoinModal.jsx';

// three.js is only downloaded when the 3D scene is actually shown.
const IslandScene = lazy(() => import('../three/IslandScene.jsx'));

/**
 * Top of the dashboard: three floating islands. They are your newest groups; free places show
 * the kinds of group you could start.
 */
export function IslandHero() {
  const { user } = useAuth();
  const { data, isPending, error, refetch } = useGroups();
  const failed = error && !data; // then we don't know if there are groups
  const groups = useMemo(() => notArchived(data), [data]);
  const hasGroups = groups?.length > 0;
  const islands = useMemo(() => dashboardIslands(groups ?? [], TYPES), [groups]);
  // Kept the same between refetches, so the 3D world is only rebuilt when a kind changes.
  const kindList = islands.map((i) => i.kind).join();
  const kinds = useMemo(() => kindList.split(','), [kindList]);
  const box = useRef(null);
  const pins = useRef([]);
  const onScreen = useOnScreen(box);
  const [use3D] = useState(canUse3D);
  const [ready, setReady] = useState(false);
  const [hover, setHover] = useState(-1);
  const [params] = useSearchParams();
  const covered = ['new', 'add', 'pay', 'got', 'remind'].some((p) => params.has(p)); // a pop-up with its own 3D is open
  const [joining, setJoining] = useState(false);

  // No 3D (reduced motion, data saver, old phone): a still picture of the same islands.
  const still = (
    <picture className="db-still">
      <source media="(max-width: 700px)" srcSet="/images/dashboard/islands-phone.webp" />
      <img src="/images/dashboard/islands.webp" alt="" />
    </picture>
  );

  return (
    <section
      ref={box}
      className={`db-hero ${hasGroups && use3D ? 'has-groups' : ''}`}
      aria-labelledby="db-title"
    >
      {isPending || failed ? null : use3D ? (
        <ThreeBoundary>
          <Suspense fallback={null}>
            <div className={`db-scene ${ready ? 'ready' : ''}`}>
              <IslandScene
                key={kindList}
                kinds={kinds}
                compact={hasGroups}
                hover={hover}
                pins={pins}
                paused={!onScreen || covered}
                onReady={() => setReady(true)}
              />
            </div>
          </Suspense>
          <div className={`db-pins ${ready ? 'ready' : ''}`}>
            {islands.map(({ key, label, to, isIdea }, i) => (
              <div key={key} ref={(el) => (pins.current[i] = el)}>
                <Link
                  to={to}
                  aria-label={isIdea ? `Start a ${label.toLowerCase()} group` : undefined}
                  className={hover === i ? 'on' : undefined}
                  onPointerEnter={() => setHover(i)}
                  onPointerLeave={() => setHover(-1)}
                  onFocus={() => setHover(i)}
                  onBlur={() => setHover(-1)}
                >
                  {isIdea && hasGroups && <Icon name="plus" size={16} />}
                  <span>{label}</span>
                  <Money paise={groups?.find((g) => g.id === key)?.myBalancePaise} />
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
          {isPending ? null : failed ? (
            <>Your groups didn’t load</>
          ) : hasGroups ? (
            <>
              Where to <em>next?</em>
            </>
          ) : (
            <>
              Where’s your <em>first group?</em>
            </>
          )}
        </h1>
        {failed && <p role="alert">{authErrorMessage(error)}</p>}
      </div>
      {!use3D && hasGroups && (
        <div className="db-names">
          {islands
            .filter((i) => !i.isIdea)
            .map((i) => (
              <Link key={i.key} to={i.to}>
                {i.label}
              </Link>
            ))}
        </div>
      )}
      <div className="db-cta">
        {failed ? (
          <Button onClick={() => refetch()}>Try again</Button>
        ) : (
          <Button to="?new">
            <Icon name="plus" size={20} />
            {hasGroups || isPending ? 'New group' : 'Create your first group'}
          </Button>
        )}
        <Button variant="frost" onClick={() => setJoining(true)}>
          <Icon name="link" size={20} />
          Join with a link
        </Button>
      </div>
      <JoinModal open={joining} onClose={() => setJoining(false)} />
    </section>
  );
}

/** What I get back (+) or owe (−) in that group. Nothing when it's even. */
function Money({ paise }) {
  return paise ? <b className={toneOf(paise)}>{signedRupees(paise)}</b> : null;
}
