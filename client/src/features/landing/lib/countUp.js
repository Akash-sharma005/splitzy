/** Splits "₹0 fees" into { before: '₹', value: 0, after: ' fees' }, or null when there is no number. */
export function splitCount(text) {
  const m = /^(\D*)(\d+)(.*)$/s.exec(String(text));
  return m ? { before: m[1], value: Number(m[2]), after: m[3] } : null;
}
