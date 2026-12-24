import { Button } from '../../../components/ui/Button.jsx';
import { rupees } from '../../../lib/money.js';
import { shortName } from '../../../lib/names.js';
import { authErrorMessage } from '../../auth/lib/errors.js';
import { useDeleteGroup, useLeaveGroup, useSetArchived } from '../hooks.js';
import { cantDelete, heldBack, nextAdmin } from '../lib/manage.js';

/** One question and one button, with the reason if it isn't possible yet. */
function Ask({ change, children }) {
  return (
    <div className="gr-side">
      {children}
      {change?.error && (
        <p className="gr-error" role="alert">
          {authErrorMessage(change.error)}
        </p>
      )}
    </div>
  );
}

export function ArchiveGroup({ group, onDone }) {
  const change = useSetArchived(group.id);
  const archive = !group.isArchived;
  return (
    <Ask change={change}>
      <p>
        {archive
          ? 'Nobody can add expenses or join. You can still settle up, and bring it back any time.'
          : 'Everyone can add expenses and invite friends again.'}
      </p>
      <Button
        loading={change.isPending}
        onClick={() =>
          change.mutate(archive, {
            onSuccess: () => onDone(`${group.name} ${archive ? 'archived' : 'is back'}`),
          })
        }
      >
        {archive ? 'Archive' : 'Bring it back'}
      </Button>
    </Ask>
  );
}

export function LeaveGroup({ group, myId, money, payments, onGone }) {
  const leave = useLeaveGroup(group.id);
  const held = heldBack(myId, { money, payments });
  if (held) {
    const mine = Math.abs(money?.balances[myId] ?? 0);
    const debts = money?.transfers.filter((t) => t.from.id === myId) ?? [];
    return (
      <Ask>
        <p>
          {held === 'owes' && `You owe ${rupees(mine)} here. Settle up first, then you can leave.`}
          {held === 'gets' && `You get back ${rupees(mine)} here. You can leave once you’re paid.`}
          {held === 'waiting' && 'One of your payments is still waiting for an answer.'}
        </p>
        {held === 'owes' &&
          debts.map(({ to, amountPaise }) => (
            <Button key={to.id} to={`?pay=${group.id}.${to.id}`} replace>
              Pay {shortName(to, group.members)} {rupees(amountPaise)}
            </Button>
          ))}
      </Ask>
    );
  }
  const heir = nextAdmin(group, myId);
  return (
    <Ask change={leave}>
      <p>
        You’ll need an invite link to come back.
        {heir && ` ${shortName(heir, group.members)} becomes the admin.`}
      </p>
      <Button
        variant="danger"
        loading={leave.isPending}
        onClick={() =>
          leave.mutate(undefined, { onSuccess: () => onGone(`You left ${group.name}`) })
        }
      >
        Leave group
      </Button>
    </Ask>
  );
}

export function DeleteGroup({ group, money, payments, onGone }) {
  const remove = useDeleteGroup(group.id);
  const held = cantDelete({ money, payments });
  if (held) {
    return (
      <Ask>
        <p>
          {held === 'open'
            ? 'Some people still owe money here. Everyone has to settle up first.'
            : 'A payment is still waiting for an answer.'}
        </p>
        {!group.isArchived && (
          <Button to="?manage=archive" replace>
            Archive it instead
          </Button>
        )}
      </Ask>
    );
  }
  return (
    <Ask change={remove}>
      <p>The group and its expenses go away for everyone, also in Insights. You can’t undo this.</p>
      <Button
        variant="danger"
        loading={remove.isPending}
        onClick={() =>
          remove.mutate(undefined, { onSuccess: () => onGone(`${group.name} deleted`) })
        }
      >
        Delete for everyone
      </Button>
    </Ask>
  );
}
