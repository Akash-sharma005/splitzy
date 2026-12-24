const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
const inIndia = (date) => new Date(date.getTime() + 5.5 * HOUR); // read it with the UTC getters

/** '2026-12-23': the date on the calendar in India. */
export const indiaDay = (date = new Date()) => inIndia(date).toISOString().slice(0, 10);

/** The Monday that this week began with, in India: '2026-12-21'. */
export function indiaWeek(date = new Date()) {
  const sinceMonday = (inIndia(date).getUTCDay() + 6) % 7;
  return indiaDay(new Date(date.getTime() - sinceMonday * DAY));
}

export const daysBefore = (days, date = new Date()) => new Date(date.getTime() - days * DAY);
