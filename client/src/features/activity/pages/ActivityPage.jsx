import { lazy, useMemo, useState } from 'react';
import { Button } from '../../../components/ui/Button.jsx';
import { Card } from '../../../components/ui/Card.jsx';
import { Sky } from '../../../components/three/Sky.jsx';
import { useMediaQuery } from '../../../hooks/useMediaQuery.js';
import { useAuth } from '../../auth/AuthContext.jsx';
import { authErrorMessage } from '../../auth/lib/errors.js';
import { groupByDay } from '../../expenses/lib/dates.js';
import { useFriends } from '../../friends/hooks.js';
import { MY_COLOR, friendColors } from '../../friends/lib/friends.js';
import { ActivityRow } from '../components/ActivityRow.jsx';
import { useMyActivity } from '../hooks.js';
import { sayActivity } from '../lib/words.js';

// three.js is only downloaded when the train is actually shown.
const TrainScene = lazy(() => import('../three/TrainScene.jsx'));

const FILTERS = [
  { kind: undefined, label: 'All' },
  { kind: 'expenses', label: 'Expenses' },
  { kind: 'payments', label: 'Payments' },
  { kind: 'people', label: 'People' },
];

/** Two short lines for a wagon: "You added" and "Dinner at Baga". */
const newsLines = ({ who, did, what, end }) =>
  what ? [`${who} ${did}`, end ? `${what} ${end}` : what] : [who, did];

/** Everything that happened in all my groups, newest first. Nobody can change this list. */
export default function ActivityPage() {
  const { user } = useAuth();
  const wide = useMediaQuery('(min-width: 860px)');
  const [kind, setKind] = useState();
  const newest = useMyActivity().data;
  const { data, error, isPending, hasNextPage, fetchNextPage, isFetchingNextPage, refetch } =
    useMyActivity(kind);
  const { data: friends } = useFriends();
  const colors = useMemo(() => friendColors(friends ?? []), [friends]);
  const colorOf = (id) => (id === user?.id ? MY_COLOR : colors[id]);

  const news = useMemo(
    () =>
      (newest ?? []).slice(0, wide ? 2 : 1).map((a) => ({
        lines: newsLines(sayActivity(a, user?.id, friends)),
        color: a.actor.id === user?.id ? MY_COLOR : colors[a.actor.id],
      })),
    [newest, wide, user?.id, colors, friends],
  );
  const days = data && groupByDay(data.map((a) => ({ ...a, date: a.at })));

  return (
    <>
      <title>Activity · Splitzy</title>
      <section className="gr-banner ac-sky">
        <Sky
          scene={TrainScene}
          look="train"
          still="/images/scenes/train.webp"
          news={news}
          narrow={!wide}
        />
        <h1>Activity</h1>
      </section>
      <Card className="ex-list ac-card" aria-label="What happened">
        <div
          className="ac-tabs ac-four"
          role="group"
          aria-label="Show"
          style={{ '--i': FILTERS.findIndex((f) => f.kind === kind) }}
        >
          {FILTERS.map((f) => (
            <button
              key={f.label}
              type="button"
              aria-pressed={kind === f.kind}
              onClick={() => setKind(f.kind)}
            >
              {f.label}
            </button>
          ))}
        </div>
        {isPending && <p role="status">Loading…</p>}
        {error && !data && (
          <div className="gr-problem" role="alert">
            <p>{authErrorMessage(error)}</p>
            <Button onClick={() => refetch()}>Try again</Button>
          </div>
        )}
        {data?.length === 0 && (
          <div className="ac-none">
            <h2>Nothing here yet</h2>
            <p>New expenses and people joining your groups show up here.</p>
          </div>
        )}
        {days?.map(({ label, items }) => (
          <section key={label} aria-label={label}>
            <h3>{label}</h3>
            <ol className="ac-line">
              {items.map((a) => (
                <li key={a.id}>
                  <ActivityRow
                    people={friends}
                    entry={a}
                    myId={user?.id}
                    color={colorOf(a.actor.id)}
                  />
                </li>
              ))}
            </ol>
          </section>
        ))}
        {hasNextPage && (
          <Button variant="soft" loading={isFetchingNextPage} onClick={() => fetchNextPage()}>
            Show more
          </Button>
        )}
      </Card>
    </>
  );
}
