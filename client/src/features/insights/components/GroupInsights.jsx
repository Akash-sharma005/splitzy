import { Button } from '../../../components/ui/Button.jsx';
import { Card } from '../../../components/ui/Card.jsx';
import { rupees } from '../../../lib/money.js';
import { authErrorMessage } from '../../auth/lib/errors.js';
import { Faces } from '../../groups/components/Faces.jsx';
import { memberColor } from '../../groups/lib/groupTypes.js';
import { useGroupInsights } from '../hooks.js';
import { runningTotal } from '../lib/chart.js';
import { everyDay, todayInIndia } from '../lib/months.js';
import { Bar, CategoryBars } from './CategoryBars.jsx';
import { SpendLine } from './SpendLine.jsx';

/** What a group has spent together: the budget, who paid, on what and when. */
export function GroupInsights({ group, myId }) {
  const { data, error, refetch } = useGroupInsights(group.id);
  if (error && !data) {
    return (
      <div className="gr-problem" role="alert">
        <p>{authErrorMessage(error)}</p>
        <Button onClick={() => refetch()}>Try again</Button>
      </div>
    );
  }
  if (!data) return <p role="status">Adding it up…</p>;
  const { totalPaise, mySharePaise, byCategory, byMember } = data;
  const days = everyDay(data.daily, todayInIndia());
  const used = group.budgetPaise ? totalPaise / group.budgetPaise : 0;
  const left = (group.budgetPaise ?? 0) - totalPaise;
  const tone = used >= 1 ? 'over' : used >= 0.8 ? 'near' : '';
  return (
    <div className="in-grid-2 in-even">
      <Card title={group.budgetPaise ? 'Trip budget' : 'Spent together'}>
        <div className="in-budget">
          <strong>{rupees(group.budgetPaise ? Math.abs(left) : totalPaise)}</strong>
          {group.budgetPaise > 0 && (
            <>
              <small className={tone}>{left < 0 ? 'over budget' : 'left'}</small>
              <i className={tone}>
                <u style={{ width: `${Math.min(100, used * 100)}%` }} />
              </i>
            </>
          )}
        </div>
        <dl className="in-facts">
          <div>
            <dt>Group spent</dt>
            <dd>{rupees(totalPaise)}</dd>
          </div>
          <div>
            <dt>Your share</dt>
            <dd>{rupees(mySharePaise)}</dd>
          </div>
        </dl>
      </Card>
      <Card title="Who paid">
        <ul className="in-bars in-people">
          {byMember.map((m) => {
            const place = group.members.findIndex((x) => x.id === m.user.id);
            const i = place < 0 ? group.members.length : place; // paid, but left the group
            return (
              <li key={m.user.id}>
                <div>
                  <Faces people={[m.user]} start={i} size={38} />
                  <Bar
                    label={m.user.id === myId ? 'You' : m.user.name}
                    amountPaise={m.paidPaise}
                    share={m.paidPaise / (byMember[0].paidPaise || 1)}
                    color={memberColor(i)}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      </Card>
      <Card title="Where it went">
        <CategoryBars parts={byCategory} />
      </Card>
      <Card title="Day by day">
        <SpendLine
          label={`The group has spent ${rupees(totalPaise)}.`}
          days={days.map((d) => d.label)}
          lines={[
            { name: 'Spent', values: runningTotal(days.map((d) => d.amountPaise)), main: true },
          ]}
          limit={group.budgetPaise}
        />
      </Card>
    </div>
  );
}
