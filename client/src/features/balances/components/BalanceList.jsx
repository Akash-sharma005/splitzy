import { Card } from '../../../components/ui/Card.jsx';
import { Button } from '../../../components/ui/Button.jsx';
import { rupees } from '../../../lib/money.js';
import { nameIn, nameOf } from '../../expenses/lib/words.js';
import { Faces } from '../../groups/components/Faces.jsx';

/** The fewest payments that settle the group. Mine have a Pay button, and money I get a Remind button. */
export function BalanceList({ transfers, members, myId, groupId, payments = [] }) {
  const people = [...members, ...transfers.flatMap((t) => [t.from, t.to])]; // some may have left
  const face = (person) => (
    <Faces
      people={[person]}
      start={Math.max(
        0,
        members.findIndex((m) => m.id === person.id),
      )}
      size={44}
    />
  );
  const waiting = (from, to) =>
    payments.some((p) => p.status === 'pending' && p.from.id === from.id && p.to.id === to.id);
  return (
    <Card title="Who pays whom" className="ex-pays">
      {transfers.length === 0 && <p className="ex-settled">Everyone is settled up</p>}
      <ul>
        {transfers.map(({ from, to, amountPaise }) => (
          <li key={from.id + to.id} className={waiting(from, to) ? 'st-wait' : undefined}>
            {face(from)}
            <span className="ex-arrow">
              <strong className={to.id === myId ? 'pos' : from.id === myId ? 'neg' : undefined}>
                {rupees(amountPaise)}
              </strong>
              <i />
            </span>
            {face(to)}
            <small>
              {nameOf(from, myId, people)} {from.id === myId ? 'pay' : 'pays'}{' '}
              {nameIn(to, myId, people)}
            </small>
            {from.id === myId &&
              (waiting(from, to) ? (
                <Button variant="soft" to={`?pay=${groupId}.${to.id}`}>
                  Waiting for {nameIn(to, myId, people)}
                </Button>
              ) : (
                <Button to={`?pay=${groupId}.${to.id}`}>Pay {rupees(amountPaise)}</Button>
              ))}
            {to.id === myId && !waiting(from, to) && members.some((m) => m.id === from.id) && (
              <Button variant="soft" to={`?remind=${groupId}.${from.id}`}>
                Remind {nameIn(from, myId, people)}
              </Button>
            )}
          </li>
        ))}
      </ul>
    </Card>
  );
}
