/** "Good morning" / "Good afternoon" / "Good evening" for an hour from 0 to 23. */
export function greetingFor(hour) {
  if (hour >= 5 && hour < 12) return 'Good morning';
  if (hour >= 12 && hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export const firstName = (name) => name?.trim().split(/\s+/)[0] || 'there';
