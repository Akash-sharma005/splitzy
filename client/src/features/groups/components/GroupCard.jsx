import { Link } from 'react-router-dom';
import { formatPaise } from '@splitzy/shared';
import { Card } from '../../../components/ui/Card.jsx';

export function GroupCard({ group }) {
  return (
    <Link to={`/app/groups/${group._id}`} className="plain-link">
      <Card title={group.name}>
        {typeof group.myBalancePaise === 'number' && (
          <p>{formatPaise(group.myBalancePaise, { showSign: true })}</p>
        )}
      </Card>
    </Link>
  );
}
