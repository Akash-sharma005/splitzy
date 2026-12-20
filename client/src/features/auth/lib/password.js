// Password strength for the signup meter. It only guides: the server rule is 8–128 characters.

export const STRENGTH_LABELS = ['Too short', 'Weak', 'Okay', 'Good', 'Strong'];

/** Score 0–4. 0 = under 8 characters. Then one point each for length 12+, mixed case,
 * a digit, and a symbol (capped at 4). Very common passwords stay at 1. */
export function scorePassword(password = '') {
  if (password.length < 8) return 0;
  if (COMMON.has(password.toLowerCase())) return 1;
  let score = 1;
  if (password.length >= 12) score += 1;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;
  return Math.min(score, 4);
}

const COMMON = new Set([
  'password',
  'password1',
  'password123',
  '12345678',
  '123456789',
  '1234567890',
  'qwertyuiop',
  'iloveyou',
  'splitzy123',
]);
