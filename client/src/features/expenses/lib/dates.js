const two = (n) => String(n).padStart(2, '0');

/** A date as <input type="date"> wants it, in the person's own time zone. */
export const toDateInput = (d) => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;

/** The day picked in the form, saved as noon so it stays the same day in nearby time zones. */
export function fromDateInput(text) {
  const [y, m, d] = text.split('-').map(Number);
  return new Date(y, m - 1, d, 12).toISOString();
}

/** "Today", "Yesterday", "20 Dec" or "20 Dec 2025". */
export function dayLabel(date, now = new Date()) {
  const day = new Date(date);
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (day.toDateString() === now.toDateString()) return 'Today';
  if (day.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return day.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    ...(day.getFullYear() !== now.getFullYear() && { year: 'numeric' }),
  });
}

/** Expenses in order → [{ label, items }], one entry per day. */
export function groupByDay(expenses, now) {
  const days = [];
  for (const e of expenses) {
    const label = dayLabel(e.date, now);
    if (days.at(-1)?.label !== label) days.push({ label, items: [] });
    days.at(-1).items.push(e);
  }
  return days;
}
