import { Link } from 'react-router-dom';
import { rupees } from '../../../lib/money.js';
import { myPart, nameOf } from '../lib/words.js';
import { CategoryIcon } from './CategoryIcon.jsx';

/**
 * One expense, with what it means for me. Opens the expense. `showGroup` is for a list
 * with several groups: it says which one it is from (`expense.group` must be filled in).
 * `people` is everyone in the list.
 */
export function ExpenseRow({ expense, people, myId, showGroup = false }) {
  const part = myPart(expense, myId);
  const group = showGroup ? expense.group : undefined;
  return (
    <Link to={`${group ? `/app/groups/${group.id}` : ''}?expense=${expense.id}`} className="ex-row">
      <CategoryIcon category={expense.category} />
      <span className="ex-row-what">
        <b>{expense.description}</b>
        <small>
          {nameOf(expense.paidBy, myId, people)} paid
          <span className={group && 'ex-wide'}> {rupees(expense.amountPaise)}</span>
          {group && ` · ${group.name}`}
        </small>
      </span>
      <span className="ex-row-me">
        {part ? (
          <>
            <small>{part > 0 ? 'you lent' : 'you borrowed'}</small>
            <strong className={part > 0 ? 'pos' : 'neg'}>{rupees(Math.abs(part))}</strong>
          </>
        ) : (
          <small>{part === null ? 'not involved' : 'just for you'}</small>
        )}
      </span>
    </Link>
  );
}
