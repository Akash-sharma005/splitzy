import { useMemo } from 'react';
import { useLocation, useParams, useSearchParams } from 'react-router-dom';
import { GROUP_TYPES, MEMBER_ROLES } from '@splitzy/shared';
import { Button } from '../../../components/ui/Button.jsx';
import { Card } from '../../../components/ui/Card.jsx';
import { Icon } from '../../../components/ui/Icon.jsx';
import { useMediaQuery } from '../../../hooks/useMediaQuery.js';
import { rupees } from '../../../lib/money.js';
import { useAuth } from '../../auth/AuthContext.jsx';
import Confetti from '../../auth/components/Confetti.jsx';
import { authErrorMessage } from '../../auth/lib/errors.js';
import { BalanceList } from '../../balances/components/BalanceList.jsx';
import { useSimplifiedBalances } from '../../balances/hooks.js';
import { ExpenseList } from '../../expenses/components/ExpenseList.jsx';
import { ConfirmCard } from '../../settlements/components/ConfirmCard.jsx';
import { useSettlements } from '../../settlements/hooks.js';
import { Faces } from '../components/Faces.jsx';
import { GroupIsland } from '../components/GroupIsland.jsx';
import { JoinToast } from '../components/JoinToast.jsx';
import { TypeBadge } from '../components/TypeBadge.jsx';
import { useGroup } from '../hooks.js';
import { toFigures } from '../lib/people.js';

export default function GroupDetailPage() {
  const { groupId } = useParams();
  const { data: group, error, refetch } = useGroup(groupId);
  const balances = useSimplifiedBalances(groupId);

  if (group && !balances.isPending) {
    return <GroupView key={group.id} group={group} money={balances.data} />;
  }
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

/** `money` is missing only if the balances couldn't be loaded. */
function GroupView({ group, money }) {
  const { user } = useAuth();
  const { state } = useLocation();
  const [params] = useSearchParams();
  const { data: payments } = useSettlements(group.id);
  const wide = useMediaQuery('(min-width: 860px)');
  const covered = ['invite', 'add', 'expense', 'pay', 'got'].some((p) => params.has(p)); // a pop-up is open
  const justTwo = group.type === GROUP_TYPES.DIRECT; // hidden group: nobody else can join
  const spent = money?.spentPaise > 0;
  const mine = money?.balances[user?.id] ?? 0;
  const people = useMemo(() => toFigures(group.members), [group.members]);

  return (
    <>
      <title>{`${group.name} · Splitzy`}</title>
      <section className={`gr-banner ${spent ? 'ex-banner' : ''}`}>
        <GroupIsland
          type={group.type}
          name={wide ? group.name : ''}
          people={people}
          paused={covered}
          {...framing(wide, spent)}
        />
        <div className="gr-banner-copy">
          {!spent && !justTwo && <TypeBadge type={group.type} />}
          <h1>{group.name}</h1>
          {spent && (
            <p className="ex-net">
              <small>{mine > 0 ? 'You get back' : mine < 0 ? 'You owe' : 'Your balance'}</small>
              <b className={mine > 0 ? 'pos' : mine < 0 ? 'neg' : undefined}>
                {mine ? rupees(Math.abs(mine)) : 'All settled'}
              </b>
            </p>
          )}
          {!justTwo && (
            <Button to="?invite" variant={spent ? 'frost' : 'primary'}>
              <Icon name="link" size={20} />
              Invite friends
            </Button>
          )}
        </div>
      </section>

      <ConfirmCard groupId={group.id} />
      <div className="db-two ex-columns">
        {!money && (
          <Card className="gr-empty">
            <p role="alert">We couldn’t load the expenses. Refresh the page to try again.</p>
          </Card>
        )}
        {money && !spent && (
          <Card className="gr-empty">
            <img src="/images/groups/food.webp" alt="" />
            <h2>No expenses yet</h2>
            <p>Add the first one and Splitzy does the maths.</p>
            <Button to="?add">
              <Icon name="plus" size={20} />
              Add expense
            </Button>
          </Card>
        )}
        {spent && <ExpenseList group={group} spentPaise={money.spentPaise} myId={user?.id} />}
        <div className="ex-side">
          {/* Also when the expense was deleted after someone paid for it. */}
          {(spent || money?.transfers.length > 0) && (
            <BalanceList
              transfers={money.transfers}
              members={group.members}
              myId={user?.id}
              groupId={group.id}
              payments={payments}
            />
          )}
          <Card
            className="ex-members"
            title="Members"
            actions={<span className="ui-badge">{group.members.length}</span>}
          >
            <ul className="gr-members">
              {group.members.map((m, i) => (
                <li key={m.id}>
                  <Faces people={[m]} start={i} size={42} />
                  <b>
                    {m.name}
                    {m.id === user?.id && ' (you)'}
                  </b>
                  {m.role === MEMBER_ROLES.ADMIN && !justTwo && (
                    <span className="ui-badge ui-badge-info">Admin</span>
                  )}
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
      <JoinToast group={group} myId={user?.id} />
      {state?.justJoined && <Confetti fire />}
    </>
  );
}

/** Where the island sits: beside the words on a computer, below them on a phone. */
function framing(wide, spent) {
  if (wide) return { dist: 9.6, look: 0.42, x: 2.2 };
  return spent
    ? { dist: 11.8, look: 1.35, x: 0.75, plane: false }
    : { dist: 10.6, look: 0.55, x: 0 };
}
