// Months are 'YYYY-MM' and days 'YYYY-MM-DD', both by the clock in India, like on the server.
const INDIA = { timeZone: 'Asia/Kolkata' };

/** '2026-12-23' */
export const todayInIndia = (now = new Date()) => now.toLocaleDateString('en-CA', INDIA);

/** The month `by` months later (or earlier): shiftMonth('2026-01', -1) is '2025-12'. */
export function shiftMonth(month, by) {
  const [y, m] = month.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1 + by)).toISOString().slice(0, 7);
}

/** The month asked for in the address, or this month when it is missing, wrong or still to come. */
export function monthFrom(text, today) {
  const now = today.slice(0, 7);
  return /^20\d\d-(0[1-9]|1[0-2])$/.test(text ?? '') && text < now ? text : now;
}

const say = (day, options) =>
  new Date(`${day}T12:00:00+05:30`).toLocaleDateString('en-IN', { ...INDIA, ...options });

/** 'December', with the year when it isn't this one: 'December 2025'. */
export const monthName = (month, today) =>
  say(`${month}-01`, {
    month: 'long',
    ...(month.slice(0, 4) !== today.slice(0, 4) && { year: 'numeric' }),
  });

/** Fills the days without expenses, up to `today`: [{ label: '20 Dec', amountPaise }]. */
export function everyDay(daily, today) {
  if (!daily.length) return [];
  const spent = new Map(daily.map((d) => [d.date, d.amountPaise]));
  const last = [today, daily.at(-1).date].sort()[1];
  const days = [];
  const at = new Date(`${daily[0].date}T00:00:00Z`);
  for (let date = daily[0].date; date <= last;) {
    days.push({
      label: say(date, { day: 'numeric', month: 'short' }),
      amountPaise: spent.get(date) ?? 0,
    });
    at.setUTCDate(at.getUTCDate() + 1);
    date = at.toISOString().slice(0, 10);
  }
  return days;
}
