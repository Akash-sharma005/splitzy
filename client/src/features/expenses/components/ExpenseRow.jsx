import { formatPaise } from '@splitzy/shared';

export function ExpenseRow({ expense }) {
  return (
    <div className="row">
      <span>{expense.description}</span>
      <strong>{formatPaise(expense.amountPaise)}</strong>
    </div>
  );
}
