import { Link } from 'react-router-dom';
import { rupees } from '../../../lib/money.js';
import { myPart, nameOf } from '../lib/words.js';
import { CategoryIcon } from './CategoryIcon.jsx';

/** One expense in the group's list, with what it means for me. Opens the expense. */
export function ExpenseRow({ expense, myId }) {
  const part = myPart(expense, myId);
  return (
    <Link to={`?expense=${expense.id}`} className="ex-row">
      <CategoryIcon category={expense.category} />
      <span className="ex-row-what">
        <b>{expense.description}</b>
        <small>
          {nameOf(expense.paidBy, myId)} paid {rupees(expense.amountPaise)}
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
