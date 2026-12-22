import { Link } from 'react-router-dom';
import { islandPicture } from '../lib/groupTypes.js';
import { Faces } from './Faces.jsx';
import { TypeBadge } from './TypeBadge.jsx';

/** One group in the list, with its island. My balance joins it when balances are built. */
export function GroupCard({ group }) {
  const count = group.members.length;
  return (
    <Link to={`/app/groups/${group.id}`} className="gr-card">
      <span className="gr-card-sky">
        <img src={islandPicture(group.type)} alt="" />
      </span>
      <span className="gr-card-body">
        <b>{group.name}</b>
        <TypeBadge type={group.type} />
        <Faces people={group.members} />
        <small>{count === 1 ? 'Just you so far' : `${count} people`}</small>
      </span>
    </Link>
  );
}
