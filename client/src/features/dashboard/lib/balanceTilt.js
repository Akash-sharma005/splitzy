const MAX = 12;

/**
 * How far the balance scale leans, in degrees. Positive = the "You are owed" side is heavier.
 * It depends on the share, not the size: owing ₹10 of ₹10 leans as far as ₹10,000 of ₹10,000.
 */
export function balanceTilt(owedPaise, owePaise) {
  const total = owedPaise + owePaise;
  return total === 0 ? 0 : ((owedPaise - owePaise) / total) * MAX;
}
