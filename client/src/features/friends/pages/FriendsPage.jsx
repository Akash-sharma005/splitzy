import { lazy, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Button } from '../../../components/ui/Button.jsx';
import { Card } from '../../../components/ui/Card.jsx';
import { Icon } from '../../../components/ui/Icon.jsx';
import { Modal } from '../../../components/ui/Modal.jsx';
import { Sky } from '../../../components/three/Sky.jsx';
import { useMediaQuery } from '../../../hooks/useMediaQuery.js';
import { rupees, signedRupees, toneOf } from '../../../lib/money.js';
import { authErrorMessage } from '../../auth/lib/errors.js';
import { shortName } from '../../../lib/names.js';
import { Face } from '../components/Face.jsx';
import { FriendDetail } from '../components/FriendDetail.jsx';
import { useFriends } from '../hooks.js';
import { friendColors, owesWords } from '../lib/friends.js';

// three.js is only downloaded when the table is actually shown.
const FriendsScene = lazy(() => import('../three/FriendsScene.jsx'));
const STILL = '/images/scenes/table.webp';

/** Who owes who, across every group. /app/friends/:friendId opens one friend in a pop-up. */
export default function FriendsPage() {
  const { data, error, refetch } = useFriends();
  if (data) return data.length ? <Friends list={data} /> : <NoFriends />;
  if (!error) return <p role="status">Loading your friends…</p>;
  return (
    <div className="gr-problem" role="alert">
      <p>{authErrorMessage(error)}</p>
      <Button onClick={() => refetch()}>Try again</Button>
    </div>
  );
}

function NoFriends() {
  return (
    <Card className="gr-empty">
      <title>Friends · Splitzy</title>
      <img src={STILL} alt="" />
      <h1>No friends here yet</h1>
      <p>Everyone in your groups shows up here. Share a group’s link to invite them.</p>
      <Button to="/app/groups">Your groups</Button>
    </Card>
  );
}

function Friends({ list }) {
  const { friendId } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const wide = useMediaQuery('(min-width: 860px)');
  const pins = useRef([]);
  const [ready, setReady] = useState(false);
  const [hover, setHover] = useState(-1);

  const colors = useMemo(() => friendColors(list), [list]);
  const figures = useMemo(
    () => list.map((f) => ({ id: f.id, color: colors[f.id], balancePaise: f.balancePaise })),
    [list, colors],
  );
  const atTable = list.slice(0, wide ? 5 : 4);
  const net = list.reduce((sum, f) => sum + f.balancePaise, 0);

  const adding = ['add', 'pay', 'remind'].some((p) => params.has(p)); // another pop-up takes over
  const friend = list.find((f) => f.id === friendId);
  const open = Boolean(friend) && !adding;

  return (
    <>
      <title>Friends · Splitzy</title>
      <section className="gr-banner fr-hero">
        <Sky
          scene={FriendsScene}
          look="table"
          still={STILL}
          friends={figures.slice(0, atTable.length)}
          layout={wide ? 'wide' : 'narrow'}
          pins={pins}
          hover={hover}
          paused={open || adding}
          onReady={() => setReady(true)}
        />
        {/* Extra way in for the mouse: the same links are in the list below. */}
        {ready && (
          <div className="fr-pins" aria-hidden="true">
            {atTable.map((f, i) => (
              <div key={f.id} ref={(el) => (pins.current[i] = el)}>
                <Link
                  to={`/app/friends/${f.id}`}
                  tabIndex={-1}
                  onPointerEnter={() => setHover(i)}
                  onPointerLeave={() => setHover(-1)}
                >
                  <span>{shortName(f, list)}</span>
                  {f.balancePaise !== 0 && (
                    <b className={toneOf(f.balancePaise)}>{signedRupees(f.balancePaise)}</b>
                  )}
                </Link>
              </div>
            ))}
          </div>
        )}
        <div className="gr-banner-copy fr-copy">
          <h1>Friends</h1>
          <p className="ex-net">
            <small>{net > 0 ? 'You get back' : net < 0 ? 'You owe' : 'Your balance'}</small>
            <b className={toneOf(net)}>{net ? rupees(Math.abs(net)) : 'All settled'}</b>
          </p>
        </div>
      </section>

      <Card className="fr-list" aria-label="Your friends">
        {list.map((f) => (
          <Link key={f.id} to={`/app/friends/${f.id}`} className="ex-row">
            <Face person={f} color={colors[f.id]} />
            <span className="ex-row-what">
              <b>{f.name}</b>
              <small>{f.groups.map((g) => g.name).join(', ')}</small>
            </span>
            <span className="ex-row-me">
              <small>{owesWords(f.balancePaise)}</small>
              {f.balancePaise !== 0 && (
                <strong className={toneOf(f.balancePaise)}>
                  {rupees(Math.abs(f.balancePaise))}
                </strong>
              )}
            </span>
          </Link>
        ))}
        <Button variant="soft" to="/app/groups">
          <Icon name="link" size={18} />
          Invite more from a group
        </Button>
      </Card>

      <Modal
        open={open}
        // The browser also reports a close we asked for ourselves: don't go anywhere then.
        onClose={() => open && navigate('/app/friends', { replace: true })}
        className="gr-modal fr-modal"
        title={friend?.name}
        art={
          <Sky
            scene={FriendsScene}
            look="table"
            still={STILL}
            friends={figures.filter((f) => f.id === friendId)}
            layout={wide ? 'pair' : 'pairNarrow'}
          />
        }
      >
        {friend && <FriendDetail friend={friend} color={colors[friend.id]} />}
      </Modal>
    </>
  );
}
