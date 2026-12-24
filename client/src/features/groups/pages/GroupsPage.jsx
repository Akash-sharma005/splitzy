import { Link, useSearchParams } from 'react-router-dom';
import { Button } from '../../../components/ui/Button.jsx';
import { Icon } from '../../../components/ui/Icon.jsx';
import { authErrorMessage } from '../../auth/lib/errors.js';
import { GroupCard } from '../components/GroupCard.jsx';
import { useGroups } from '../hooks.js';
import { notArchived } from '../lib/manage.js';

/** Archived groups have their own tab, which is only there when you have some. */
export default function GroupsPage() {
  const { data: groups, isPending, error, refetch } = useGroups();
  const [params] = useSearchParams();
  const active = notArchived(groups);
  const archived = groups?.filter((g) => g.isArchived) ?? [];
  const old = archived.length > 0 && params.get('tab') === 'archived';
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
      {archived.length > 0 && (
        <nav className="ac-tabs in-tabs" aria-label="Show" style={{ '--i': old ? 1 : 0 }}>
          <Link to="?" replace aria-current={old ? undefined : 'page'}>
            Active
          </Link>
          <Link to="?tab=archived" replace aria-current={old ? 'page' : undefined}>
            Archived
          </Link>
        </nav>
      )}
      {groups && (
        <div className="gr-cards">
          {(old ? archived : active).map((g) => (
            <GroupCard key={g.id} group={g} />
          ))}
          {!old && (
            <Link to="?new" className="gr-card gr-card-new">
              <i>
                <Icon name="plus" size={30} />
              </i>
              {groups.length ? 'Create a group' : 'Create your first group'}
            </Link>
          )}
        </div>
      )}
    </>
  );
}
