export const TRIP_BUDGET_PAISE = 2400000;

/** 'ok' below 80%, 'warn' from 80%, 'over' from 100%. */
export function budgetLevel(spentPaise, budgetPaise = TRIP_BUDGET_PAISE) {
  const k = spentPaise / budgetPaise;
  return k >= 1 ? 'over' : k >= 0.8 ? 'warn' : 'ok';
}
