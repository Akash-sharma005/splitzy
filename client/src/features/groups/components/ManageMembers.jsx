import { useState } from 'react';
import { MEMBER_ROLES } from '@splitzy/shared';
import { Button } from '../../../components/ui/Button.jsx';
import { rupees } from '../../../lib/money.js';
import { authErrorMessage } from '../../auth/lib/errors.js';
import { useRemoveMember, useSetRole } from '../hooks.js';
import { heldBack } from '../lib/manage.js';
import { Faces } from './Faces.jsx';

const { ADMIN, MEMBER } = MEMBER_ROLES;

/** Admins only. Tap someone to make them an admin or remove them. */
export function ManageMembers({ group, myId, money, payments, onDone }) {
  const [openId, setOpenId] = useState(null);
  return (
    <div className="gr-side">
      <ul className="gr-members mg-members">
        {group.members.map((m, i) => {
          const paise = money?.balances[m.id] ?? 0;
          const about = (
            <>
              <Faces people={[m]} start={i} size={42} />
              <span>
                <b>{m.id === myId ? 'You' : m.name}</b>
                {paise !== 0 && (
                  <small className={paise > 0 ? 'pos' : 'neg'}>
                    {paise > 0 ? 'Gets back' : 'Owes'} {rupees(Math.abs(paise))}
                  </small>
                )}
              </span>
              {m.role === ADMIN && <span className="ui-badge ui-badge-info">Admin</span>}
            </>
          );
          return (
            <li key={m.id}>
              {m.id === myId ? (
                <div className="mg-row">{about}</div>
              ) : (
                <button
                  type="button"
                  className="mg-row"
                  aria-expanded={openId === m.id}
                  onClick={() => setOpenId(openId === m.id ? null : m.id)}
                >
                  {about}
                  <i aria-hidden="true" />
                </button>
              )}
              {openId === m.id && (
                <Actions
                  group={group}
                  member={m}
                  held={heldBack(m.id, { money, payments })}
                  onDone={(text) => {
                    setOpenId(null);
                    onDone(text);
                  }}
                />
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function Actions({ group, member, held, onDone }) {
  const [sure, setSure] = useState(false);
  const setRole = useSetRole(group.id);
  const remove = useRemoveMember(group.id);
  const error = setRole.error || remove.error;
  const first = member.name.split(' ')[0];
  const wasAdmin = member.role === ADMIN;
  const message = error && (
    <p className="gr-error" role="alert">
      {authErrorMessage(error)}
    </p>
  );
  // Not mutate's onSuccess: this row is gone by then, and it wouldn't be called.
  const removeNow = async () => {
    try {
      await remove.mutateAsync(member.id);
      onDone(`${first} removed`);
    } catch {
      // `error` shows why
    }
  };
  if (sure) {
    return (
      <div className="gr-ask">
        <p>Remove {first}? They can still come back with the invite link.</p>
        {message}
        <Button variant="secondary" onClick={() => setSure(false)}>
          Keep
        </Button>
        <Button variant="danger" loading={remove.isPending} onClick={removeNow}>
          Remove
        </Button>
      </div>
    );
  }
  return (
    <div className="gr-ask">
      {held && (
        <p>
          {held === 'waiting'
            ? `A payment with ${first} is still waiting for an answer.`
            : `You can remove ${first} once they’re settled up.`}
        </p>
      )}
      {message}
      <Button
        variant="secondary"
        loading={setRole.isPending}
        onClick={() =>
          setRole.mutate(
            { userId: member.id, role: wasAdmin ? MEMBER : ADMIN },
            {
              onSuccess: () =>
                onDone(wasAdmin ? `${first} isn’t an admin now` : `${first} is an admin now`),
            },
          )
        }
      >
        {wasAdmin ? 'Remove as admin' : 'Make admin'}
      </Button>
      <Button variant="danger" disabled={Boolean(held)} onClick={() => setSure(true)}>
        Remove
      </Button>
    </div>
  );
}
