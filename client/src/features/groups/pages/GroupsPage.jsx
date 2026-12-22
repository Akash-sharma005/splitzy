import { Link } from 'react-router-dom';
import { Button } from '../../../components/ui/Button.jsx';
import { Icon } from '../../../components/ui/Icon.jsx';
import { authErrorMessage } from '../../auth/lib/errors.js';
import { GroupCard } from '../components/GroupCard.jsx';
import { useGroups } from '../hooks.js';

export default function GroupsPage() {
  const { data: groups, isPending, error, refetch } = useGroups();
  return (
    <>
      <title>Groups · Splitzy</title>
      <div className="gr-head">
        <h1>Your groups</h1>
        {groups?.length > 0 && (
          <Button to="?new">
            <Icon name="plus" size={20} />
            New group
          </Button>
        )}
      </div>
      {error && !groups && (
        <div className="gr-problem" role="alert">
          <p>{authErrorMessage(error)}</p>
          <Button onClick={() => refetch()}>Try again</Button>
        </div>
      )}
      {isPending && <p role="status">Loading your groups…</p>}
      {groups && (
        <div className="gr-cards">
          {groups.map((g) => (
            <GroupCard key={g.id} group={g} />
          ))}
          <Link to="?new" className="gr-card gr-card-new">
            <i>
              <Icon name="plus" size={30} />
            </i>
            {groups.length ? 'Create a group' : 'Create your first group'}
          </Link>
        </div>
      )}
    </>
  );
}
