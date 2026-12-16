import { useMemo } from 'react';
import { calculateSplits, formatPaise } from '@splitzy/shared';

/**
 * Live preview of a split using the SAME calculator the server uses,
 * so what the user sees is exactly what gets saved.
 */
export function SplitEditor({ amountPaise, splitType, participants }) {
  const result = useMemo(() => {
    try {
      return { splits: calculateSplits({ amountPaise, splitType, participants }) };
    } catch (err) {
      return { error: err.message };
    }
  }, [amountPaise, splitType, participants]);

  if (!amountPaise) return null;
  if (result.error) return <p className="form-error">{result.error}</p>;
  return (
    <ul className="split-preview">
      {result.splits.map((s) => (
        <li key={s.user}>
          {s.user}: {formatPaise(s.amountPaise)}
        </li>
      ))}
    </ul>
  );
}
