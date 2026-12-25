import { Link } from 'react-router-dom';
import { rupees } from '../../../lib/money.js';
import { islandPicture } from '../lib/groupTypes.js';
import { Faces } from './Faces.jsx';
import { TypeBadge } from './TypeBadge.jsx';

/** One group in the list, with its island and my balance in it. */
export function GroupCard({ group }) {
  const count = group.members.length;
  const balance = group.myBalancePaise ?? 0;
  return (
    <Link to={`/app/groups/${group.id}`} className="gr-card">
      <span className="gr-card-sky">
        <img src={islandPicture(group.type)} alt="" />
      </span>
      <span className="gr-card-body">
        <span className="gr-card-row">
          <b>{group.name}</b>
          <TypeBadge type={group.type} />
        </span>
        <span className="gr-card-row">
          <Faces people={group.members} />
          {balance ? (
            <small className={balance > 0 ? 'pos' : 'neg'}>
              {balance > 0 ? 'You get back' : 'You owe'} {rupees(Math.abs(balance))}
            </small>
          ) : (
            <small>{count === 1 ? 'Just you so far' : `${count} people`}</small>
          )}
        </span>
      </span>
    </Link>
  );
}
