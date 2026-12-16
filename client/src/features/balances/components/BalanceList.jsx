import { formatPaise } from '@splitzy/shared';

export function BalanceList({ transfers = [] }) {
  if (!transfers.length) return <p className="muted">All settled up 🎉</p>;
  return (
    <ul>
      {transfers.map((t) => (
        <li key={`${t.from}-${t.to}`}>
          {t.from} pays {t.to} {formatPaise(t.amountPaise)}
        </li>
      ))}
    </ul>
  );
}
