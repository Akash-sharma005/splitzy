import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../../../components/ui/Button.jsx';
import { Card } from '../../../components/ui/Card.jsx';
import { rupees } from '../../../lib/money.js';
import { firstName } from '../../dashboard/lib/greeting.js';
import { Face } from '../../friends/components/Face.jsx';
import { useFriends } from '../../friends/hooks.js';
import { friendColors } from '../../friends/lib/friends.js';
import { useConfirmPayment, usePendingSettlements, useRejectPayment } from '../hooks.js';

const HOW = { upi: 'by UPI', cash: 'in cash', other: '' };

/** "Priya paid you ₹980. Did you get it?" Only my yes changes the balance. */
export function ConfirmCard({ groupId }) {
  const navigate = useNavigate();
  const { data } = usePendingSettlements();
  const { data: friends } = useFriends();
  const colors = friendColors(friends ?? []);
  const confirm = useConfirmPayment();
  const reject = useRejectPayment();
  const [told, setTold] = useState('');
  const busy = (change, s) => change.isPending && change.variables.id === s.id;
  // Answered on another phone, or taken back: the card goes away, so say why.
  const onError = (error) =>
    setTold([404, 409].includes(error.status) ? 'That payment was changed' : error.message);
  const list = (data ?? []).filter((s) => !groupId || s.group.id === groupId);
  return (
    <>
      {list.map((s) => (
        <Card key={s.id} className="st-ask" aria-label="Did you get it?">
          <span className="st-coin">
            <Face person={s.from} color={colors[s.from.id]} size={58} />
            <i aria-hidden="true">₹</i>
          </span>
          <div>
            <h2>
              {firstName(s.from.name)} paid you <b>{rupees(s.amountPaise)}</b>
            </h2>
            <p>
              {s.group.name}, {HOW[s.method]}. Did you get it?
            </p>
          </div>
          <span className="st-answers">
            <Button
              variant="soft"
              loading={busy(reject, s)}
              onClick={() =>
                reject.mutate(s, {
                  onSuccess: () => setTold(`We’ll tell ${firstName(s.from.name)}`),
                  onError,
                })
              }
            >
              Not yet
            </Button>
            <Button
              loading={busy(confirm, s)}
              onClick={() =>
                confirm.mutate(s, {
                  onSuccess: () => navigate(`?got=${s.group.id}.${s.id}`),
                  onError,
                })
              }
            >
              Yes, got it
            </Button>
          </span>
        </Card>
      ))}
      <div role="status">
        {told && (
          <div className="gr-toast" key={told}>
            {told}
          </div>
        )}
      </div>
    </>
  );
}
