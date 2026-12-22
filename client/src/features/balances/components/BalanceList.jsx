import { Card } from '../../../components/ui/Card.jsx';
import { rupees } from '../../../lib/money.js';
import { nameIn, nameOf } from '../../expenses/lib/words.js';
import { Faces } from '../../groups/components/Faces.jsx';

/** The fewest payments that settle the group. Paying from here comes with settling up. */
export function BalanceList({ transfers, members, myId }) {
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
  return (
    <Card title="Who pays whom" className="ex-pays">
      {transfers.length === 0 && <p className="ex-settled">Everyone is settled up</p>}
      <ul>
        {transfers.map(({ from, to, amountPaise }) => (
          <li key={from.id + to.id}>
            {face(from)}
            <span className="ex-arrow">
              <strong className={to.id === myId ? 'pos' : from.id === myId ? 'neg' : undefined}>
                {rupees(amountPaise)}
              </strong>
              <i />
            </span>
            {face(to)}
            <small>
              {nameOf(from, myId)} {from.id === myId ? 'pay' : 'pays'} {nameIn(to, myId)}
            </small>
          </li>
        ))}
      </ul>
    </Card>
  );
}
