import { Button } from '../../../components/ui/Button.jsx';
import { Card } from '../../../components/ui/Card.jsx';
import { rupees } from '../../../lib/money.js';
import { authErrorMessage } from '../../auth/lib/errors.js';
import { useExpenses } from '../hooks.js';
import { groupByDay } from '../lib/dates.js';
import { ExpenseRow } from './ExpenseRow.jsx';

/** The group's expenses by day. A trip with a budget shows how much of it is spent. */
export function ExpenseList({ group, spentPaise, myId }) {
  const { data, error, isPending, hasNextPage, fetchNextPage, isFetchingNextPage, refetch } =
    useExpenses(group.id);
  const budget = group.budgetPaise;
  const people = [...group.members, ...(data ?? []).map((e) => e.paidBy)]; // some may have left
  return (
    <Card
      title="Expenses"
      className="ex-list"
      actions={
        <span className={`ui-badge ${budget && spentPaise > budget ? 'ui-badge-warn' : ''}`}>
          {rupees(spentPaise)} {budget ? `of ${rupees(budget)}` : 'spent'}
        </span>
      }
    >
      {isPending && <p role="status">Loading…</p>}
      {error && !data && (
        <div className="gr-problem" role="alert">
          <p>{authErrorMessage(error)}</p>
          <Button onClick={() => refetch()}>Try again</Button>
        </div>
      )}
      {data &&
        groupByDay(data).map(({ label, items }) => (
          <section key={label} aria-label={label}>
            <h3>{label}</h3>
            {items.map((e) => (
              <ExpenseRow key={e.id} expense={e} people={people} myId={myId} />
            ))}
          </section>
        ))}
      {hasNextPage && (
        <Button variant="soft" loading={isFetchingNextPage} onClick={() => fetchNextPage()}>
          Show more
        </Button>
      )}
    </Card>
  );
}
