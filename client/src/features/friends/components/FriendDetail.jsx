import { Link, useNavigate } from 'react-router-dom';
import { GROUP_TYPES } from '@splitzy/shared';
import { Button } from '../../../components/ui/Button.jsx';
import { Icon } from '../../../components/ui/Icon.jsx';
import { rupees, signedRupees, toneOf } from '../../../lib/money.js';
import { useAuth } from '../../auth/AuthContext.jsx';
import { authErrorMessage } from '../../auth/lib/errors.js';
import { firstName } from '../../dashboard/lib/greeting.js';
import { islandPicture } from '../../groups/lib/groupTypes.js';
import { useDirectGroup } from '../hooks.js';
import { MY_COLOR, owesWords } from '../lib/friends.js';
import { Face } from './Face.jsx';

/** What is open between me and one friend, in total and per group. */
export function FriendDetail({ friend, color }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const direct = useDirectGroup();
  const total = friend.balancePaise;

  const owe = friend.groups.filter((g) => g.balancePaise < 0);
  const owed = friend.groups.filter((g) => g.balancePaise > 0);

  return (
    <div className="gr-side">
      <div className="ex-net fr-big">
        <small>{total ? owesWords(total) : 'Between you two'}</small>
        <b className={toneOf(total)}>{total ? rupees(Math.abs(total)) : 'All settled'}</b>
      </div>
      <ul className="fr-groups">
        {friend.groups.map((g) => (
          <li key={g.id}>
            <Link to={`/app/groups/${g.id}`}>
              {g.type === GROUP_TYPES.DIRECT ? (
                <span className="fr-pair">
                  <Face person={user} color={MY_COLOR} size={28} />
                  <Face person={friend} color={color} size={28} />
                </span>
              ) : (
                <img src={islandPicture(g.type)} alt="" />
              )}
              <b>{g.name}</b>
              <strong className={toneOf(g.balancePaise)}>
                {g.balancePaise ? signedRupees(g.balancePaise) : 'Settled'}
              </strong>
            </Link>
          </li>
        ))}
      </ul>
      {direct.error && (
        <p className="gr-error" role="alert">
          {authErrorMessage(direct.error)}
        </p>
      )}
      {owe.map((g) => (
        <Button key={g.id} to={`?pay=${g.id}.${friend.id}`}>
          Pay {rupees(-g.balancePaise)}
          {owe.length + friend.groups.length > 2 && ` for ${g.name}`}
        </Button>
      ))}
      {owed.map((g) => (
        <Button
          key={g.id}
          variant={owe.length ? 'soft' : 'primary'}
          to={`?remind=${g.id}.${friend.id}`}
        >
          Remind {firstName(friend.name)}
          {owed.length > 1 && ` for ${g.name}`}
        </Button>
      ))}
      <Button
        variant={owe.length + owed.length ? 'soft' : 'primary'}
        loading={direct.isPending}
        onClick={() =>
          direct.mutate(friend.id, { onSuccess: (group) => navigate(`?add=${group.id}`) })
        }
      >
        <Icon name="plus" size={20} />
        Add expense with {firstName(friend.name)}
      </Button>
    </div>
  );
}
