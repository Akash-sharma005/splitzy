import { dayLabel, fromDateInput, toDateInput } from '../lib/dates.js';

/** Shows "Today" and opens the phone's or browser's own calendar when tapped. */
export function DayField({ value, onChange }) {
  return (
    <label className="ex-day">
      <span aria-hidden="true">{dayLabel(fromDateInput(value))}</span>
      <input
        type="date"
        aria-label="Date"
        value={value}
        min="2000-01-01"
        max={toDateInput(new Date())}
        onClick={(e) => {
          try {
            e.currentTarget.showPicker();
          } catch {
            // Older browsers open it by themselves.
          }
        }}
        onChange={(e) => e.target.value && onChange(e.target.value)}
      />
    </label>
  );
}
