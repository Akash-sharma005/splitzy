import { shortName } from '../../../lib/names.js';
import { lazy, useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useMatch, useNavigate, useSearchParams } from 'react-router-dom';
import { GROUP_TYPES, MEMBER_ROLES } from '@splitzy/shared';
import { Sky } from '../../../components/three/Sky.jsx';
import { Button } from '../../../components/ui/Button.jsx';
import { Icon } from '../../../components/ui/Icon.jsx';
import { Modal } from '../../../components/ui/Modal.jsx';
import { useAuth } from '../../auth/AuthContext.jsx';
import { useSimplifiedBalances } from '../../balances/hooks.js';
import { useSettlements } from '../../settlements/hooks.js';
import { useGroup } from '../hooks.js';
import { formOf, isAdmin } from '../lib/manage.js';
import { namesText, toFigures } from '../lib/people.js';
import { ArchiveGroup, DeleteGroup, LeaveGroup } from './ManageActions.jsx';
import { ManageForm } from './ManageForm.jsx';
import { ManageMembers } from './ManageMembers.jsx';

// three.js is only downloaded when the door is actually shown.
const DoorScene = lazy(() => import('../three/DoorScene.jsx'));

/**
 * Everything you can do to a group, opened by the address, so Back closes it:
 *   /app/groups/:id?manage                                       the list
 *   ?manage=edit, members, archive, leave or delete              one of them
 */
export function ManageDialog() {
  const [params] = useSearchParams();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const pageGroupId = useMatch('/app/groups/:groupId')?.params.groupId;
  const groupId = params.has('manage') ? pageGroupId : undefined;

  const { data: group } = useGroup(groupId);
  const { data: money, isPending } = useSimplifiedBalances(groupId);
  const { data: payments } = useSettlements(groupId);
  const [name, setName] = useState(null); // what is being typed, shown on the board
  const [toast, setToast] = useState('');
  const clearToast = useCallback(() => setToast(''), []);

  const open = Boolean(groupId && group && !isPending && group.type !== GROUP_TYPES.DIRECT);
  const view = open ? viewFor(params.get('manage'), group) : 'menu';
  if (view !== 'edit' && name !== null) setName(null);
  const people = useMemo(() => toFigures(group?.members ?? []), [group?.members]);

  const close = () => {
    if (groupId) navigate(pathname, { replace: true });
  };
  const done = (text) => {
    setToast(text);
    close();
  };
  const gone = (text) => {
    setToast(text);
    navigate('/app/groups', { replace: true });
  };
  // Inside the pop-up while it is open, or it would be hidden behind it.
  const news = <Toast text={toast} onDone={clearToast} />;
  const all = { group, myId: user?.id, money, payments };

  return (
    <>
      <Modal
        open={open}
        onClose={close}
        className="gr-modal mg-modal"
        title={open && titleFor(view, group)}
        art={
          <Sky
            scene={DoorScene}
            look="door"
            still="/images/scenes/door.webp"
            show={view === 'archive' && group?.isArchived ? 'unarchive' : view}
            name={name ?? group?.name ?? ''}
            people={people}
            myId={user?.id}
          />
        }
      >
        {view === 'menu' && open && <Menu group={group} myId={user?.id} />}
        {view === 'edit' && (
          <ManageForm
            group={group}
            start={formOf(group)}
            onName={setName}
            onDone={() => done('Saved')}
          />
        )}
        {view === 'members' && <ManageMembers {...all} onDone={setToast} />}
        {view === 'archive' && <ArchiveGroup group={group} onDone={done} />}
        {view === 'leave' && <LeaveGroup {...all} onGone={gone} />}
        {view === 'delete' && <DeleteGroup {...all} onGone={gone} />}
        {view !== 'menu' && (
          <Button variant="ghost" className="mg-back" to="?manage" replace>
            Back
          </Button>
        )}
        {news}
      </Modal>
      {!open && news}
    </>
  );
}

/** What this person may see. Anything else in the address opens the list. */
function viewFor(asked, group) {
  const allowed = [
    group.members.length > 1 && 'leave',
    ...(isAdmin(group)
      ? [!group.isArchived && 'edit', group.members.length > 1 && 'members', 'archive', 'delete']
      : []),
  ];
  return asked && allowed.includes(asked) ? asked : 'menu';
}

function titleFor(view, group) {
  return {
    menu: group.name,
    edit: group.type === GROUP_TYPES.TRIP ? 'Name and budget' : 'Group name',
    members: 'Members',
    archive: group.isArchived ? 'Bring it back?' : 'Archive this group?',
    leave: `Leave ${group.name}?`,
    delete: `Delete ${group.name}?`,
  }[view];
}

function Menu({ group, myId }) {
  const row = (view, icon, label, className = '') =>
    viewFor(view, group) === view && (
      <Link to={`?manage=${view}`} replace className={`pf-row ${className}`}>
        <span className="pf-tile">
          <Icon name={icon} />
        </span>
        <b>{label}</b>
        <Icon name="next" size={18} />
      </Link>
    );
  const admins = group.members.filter((m) => m.role === MEMBER_ROLES.ADMIN && m.id !== myId);
  return (
    <div className="gr-side mg-menu">
      <nav aria-label="Manage group">
        {row('edit', 'pen', titleFor('edit', group))}
        {row('members', 'groups', 'Members')}
        {row('archive', 'archive', group.isArchived ? 'Bring it back' : 'Archive')}
        {row('leave', 'logout', 'Leave group', 'out')}
        {row('delete', 'bin', 'Delete group', 'out')}
      </nav>
      {!isAdmin(group) && (
        <p>
          {namesText(admins.map((m) => shortName(m, group.members)))} can change the name and the
          members.
        </p>
      )}
    </div>
  );
}

function Toast({ text, onDone }) {
  useEffect(() => {
    if (!text) return undefined;
    const timer = setTimeout(onDone, 4000);
    return () => clearTimeout(timer);
  }, [text, onDone]);
  return (
    <div role="status">
      {text && (
        <div className="gr-toast" key={text}>
          {text}
        </div>
      )}
    </div>
  );
}
