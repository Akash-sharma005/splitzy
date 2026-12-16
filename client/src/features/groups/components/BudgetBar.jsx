import { formatPaise } from '@splitzy/shared';

/** Trip budget progress. Turns amber at 80%, red at 100% (same thresholds as the budget-alert job). */
export function BudgetBar({ spentPaise, budgetPaise }) {
  if (!budgetPaise) return null;
  const pct = Math.min(100, Math.round((spentPaise / budgetPaise) * 100));
  const tone = pct >= 100 ? 'danger' : pct >= 80 ? 'warn' : 'ok';
  return (
    <div className="budget">
      <div className="budget-track">
        <div className={`budget-fill budget-${tone}`} style={{ width: `${pct}%` }} />
      </div>
      <small>
        {formatPaise(spentPaise)} of {formatPaise(budgetPaise)} ({pct}%)
      </small>
    </div>
  );
}
