import { STRENGTH_LABELS, scorePassword } from '../lib/password.js';

const COLORS = ['#e2e6ee', '#dc2626', '#d97706', '#2557d6', '#0f766e'];
// 😬 weak → 🙂 okay/good → 💪 strong
const FACES = ['😬', '😬', '🙂', '🙂', '💪'];

/** Four bars that fill as the password gets stronger. Only a guide; it never blocks. */
export default function StrengthMeter({ password }) {
  if (!password) return null;
  const score = scorePassword(password);
  return (
    <div className="mt-2" aria-live="polite">
      <div className="flex gap-1.5" aria-hidden="true">
        {[1, 2, 3, 4].map((n) => (
          <span
            key={n}
            className="h-1.5 flex-1 rounded-full transition-colors duration-300"
            style={{ background: score >= n ? COLORS[score] : COLORS[0] }}
          />
        ))}
      </div>
      <p
        className="mt-1.5 flex items-center gap-1.5 text-[12px] font-semibold"
        style={{ color: COLORS[score] === '#e2e6ee' ? '#5c667a' : COLORS[score] }}
      >
        <span key={FACES[score]} className="auth-face" aria-hidden="true">
          {FACES[score]}
        </span>
        Password strength: {STRENGTH_LABELS[score]}
      </p>
    </div>
  );
}
