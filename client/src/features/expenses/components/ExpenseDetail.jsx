import { Button } from '../../../components/ui/Button.jsx';
import { rupees } from '../../../lib/money.js';
import { authErrorMessage } from '../../auth/lib/errors.js';
import { Faces } from '../../groups/components/Faces.jsx';
import { timeAgo } from '../../notifications/lib.js';
import { useDeleteExpense, useExpenseHistory, useRestoreExpense } from '../hooks.js';
import { dayLabel } from '../lib/dates.js';
import { historyLine, nameOf } from '../lib/words.js';

/** One expense: everyone's share and its history. `canChange`: I added it, or I'm an admin. */
export function ExpenseDetail({ groupId, expense, people, myId, canChange, onDeleted }) {
  const { data: history } = useExpenseHistory(groupId, expense.id);
  const remove = useDeleteExpense(groupId);
  const restore = useRestoreExpense(groupId);
  const error = remove.error || restore.error;
  const day = dayLabel(expense.date);

  return (
    <div className="gr-side">
      <div className="ex-total">
        <strong className={expense.isDeleted ? 'gone' : undefined}>
          {rupees(expense.amountPaise)}
        </strong>
        <span>
          {nameOf(expense.paidBy, myId, people)} paid,{' '}
          {/^\d/.test(day) ? `on ${day}` : day.toLowerCase()}
        </span>
      </div>
      <ul className="ex-shares">
        {expense.splits.map((s) => (
          <li key={s.user.id}>
            <span className="ex-person">
              <Faces
                people={[s.user]}
                start={people.findIndex((p) => p.id === s.user.id)}
                size={40}
              />
              <b>{nameOf(s.user, myId, people)}</b>
            </span>
            <strong>{rupees(s.amountPaise)}</strong>
          </li>
        ))}
      </ul>
      {history && (
        <ul className="ex-history" aria-label="History">
          {history.map((h) => (
            <li key={h.id}>
              {historyLine(h, people, myId)}
              <small>{timeAgo(h.at)}</small>
            </li>
          ))}
        </ul>
      )}
      {error && (
        <p className="gr-error" role="alert">
          {authErrorMessage(error)}
        </p>
      )}
      {canChange && !expense.isDeleted && (
        <div className="ex-actions">
          <Button to={`?expense=${expense.id}&edit`} replace>
            Edit
          </Button>
          <Button
            variant="ghost"
            loading={remove.isPending}
            onClick={() => remove.mutate(expense.id, { onSuccess: onDeleted })}
          >
            Delete
          </Button>
        </div>
      )}
      {expense.isDeleted && (
        <>
          <p>This expense was deleted, so it doesn’t count.</p>
          {canChange && (
            <Button loading={restore.isPending} onClick={() => restore.mutate(expense.id)}>
              Bring it back
            </Button>
          )}
        </>
      )}
    </div>
  );
}
