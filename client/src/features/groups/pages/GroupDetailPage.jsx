import { useMemo } from 'react';
import { useLocation, useParams, useSearchParams } from 'react-router-dom';
import { MEMBER_ROLES } from '@splitzy/shared';
import { Button } from '../../../components/ui/Button.jsx';
import { Card } from '../../../components/ui/Card.jsx';
import { Icon } from '../../../components/ui/Icon.jsx';
import { useMediaQuery } from '../../../hooks/useMediaQuery.js';
import { useAuth } from '../../auth/AuthContext.jsx';
import Confetti from '../../auth/components/Confetti.jsx';
import { authErrorMessage } from '../../auth/lib/errors.js';
import { Faces } from '../components/Faces.jsx';
import { GroupIsland } from '../components/GroupIsland.jsx';
import { JoinToast } from '../components/JoinToast.jsx';
import { TypeBadge } from '../components/TypeBadge.jsx';
import { useGroup } from '../hooks.js';
import { toFigures } from '../lib/people.js';

export default function GroupDetailPage() {
  const { groupId } = useParams();
  const { data: group, error, refetch } = useGroup(groupId);

  if (group) return <GroupView key={group.id} group={group} />;
  if (!error) return <p role="status">Loading your group…</p>;
  // The server says "not found" for groups you aren't in, so their ids can't be guessed.
  if (error.status === 404) {
    return (
      <div className="gr-problem">
        <h1>You’re not in this group</h1>
        <p>Ask a friend in it for the invite link.</p>
        <Button to="/app/groups">Your groups</Button>
      </div>
    );
  }
  return (
    <div className="gr-problem" role="alert">
      <p>{authErrorMessage(error)}</p>
      <Button onClick={() => refetch()}>Try again</Button>
    </div>
  );
}

function GroupView({ group }) {
  const { user } = useAuth();
  const { state } = useLocation();
  const [params] = useSearchParams();
  const wide = useMediaQuery('(min-width: 860px)');
  const people = useMemo(() => toFigures(group.members), [group.members]);

  return (
    <>
      <title>{`${group.name} · Splitzy`}</title>
      <section className="gr-banner">
        <GroupIsland
          type={group.type}
          name={wide ? group.name : ''}
          people={people}
          paused={params.has('invite')}
          dist={wide ? 9.6 : 10.6}
          look={wide ? 0.42 : 0.55}
          x={wide ? 2.2 : 0}
        />
        <div className="gr-banner-copy">
          <TypeBadge type={group.type} />
          <h1>{group.name}</h1>
          <Button to="?invite">
            <Icon name="link" size={20} />
            Invite friends
          </Button>
        </div>
      </section>

      <div className="db-two">
        <Card className="gr-empty">
          <img src="/images/groups/food.webp" alt="" />
          <h2>No expenses yet</h2>
          <p>Adding expenses is coming next.</p>
        </Card>
        <Card title="Members" actions={<span className="ui-badge">{group.members.length}</span>}>
          <ul className="gr-members">
            {group.members.map((m, i) => (
              <li key={m.id}>
                <Faces people={[m]} start={i} size={42} />
                <b>
                  {m.name}
                  {m.id === user?.id && ' (you)'}
                </b>
                {m.role === MEMBER_ROLES.ADMIN && (
                  <span className="ui-badge ui-badge-info">Admin</span>
                )}
              </li>
            ))}
          </ul>
        </Card>
      </div>
      <JoinToast group={group} myId={user?.id} />
      {state?.justJoined && <Confetti fire />}
    </>
  );
}
