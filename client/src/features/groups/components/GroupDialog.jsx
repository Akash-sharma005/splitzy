import { useMemo, useState } from 'react';
import { useLocation, useMatch, useNavigate, useSearchParams } from 'react-router-dom';
import { Modal } from '../../../components/ui/Modal.jsx';
import { useMediaQuery } from '../../../hooks/useMediaQuery.js';
import { useAuth } from '../../auth/AuthContext.jsx';
import { useGroup } from '../hooks.js';
import { typeOf } from '../lib/groupTypes.js';
import { toFigures } from '../lib/people.js';
import { CreateGroupForm } from './CreateGroupForm.jsx';
import { GroupIsland } from './GroupIsland.jsx';
import { ShareLink } from './ShareLink.jsx';

/**
 * The big pop-up with an island. It is opened by the address, so Back closes it and any
 * button can link to it:
 *   ?new or ?new=flat                     create a group
 *   /app/groups/:id?invite                share its link (?invite=new right after creating)
 * Both screens share one 3D scene, so the island stays put when the group is created.
 */
export function GroupDialog() {
  const [params] = useSearchParams();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const groupId = useMatch('/app/groups/:groupId')?.params.groupId;

  const creating = params.has('new');
  const inviting = !creating && params.has('invite') && Boolean(groupId);
  const { data: group } = useGroup(inviting ? groupId : undefined);
  const { user } = useAuth();
  const wide = useMediaQuery('(min-width: 860px)');

  const [draft, setDraft] = useState(null);
  if (!creating && draft) setDraft(null); // next time starts empty
  const form = draft ?? { type: typeOf(params.get('new')).id, name: '', budget: '' };

  const people = useMemo(
    () => toFigures(group?.members ?? [{ id: user?.id }]),
    [group?.members, user?.id],
  );

  // An archived group takes no new people.
  const open = creating || (inviting && Boolean(group) && !group.isArchived);
  const close = () => {
    if (creating || inviting) navigate(pathname, { replace: true });
  };
  const justMade = params.get('invite') === 'new';

  return (
    <Modal
      open={open}
      onClose={close}
      className="gr-modal"
      title={titleFor({ creating, justMade, group })}
      art={
        <GroupIsland
          type={creating ? form.type : group?.type}
          name={creating ? form.name.trim() || typeOf(form.type).example : group?.name}
          people={people}
          lift={wide ? 0 : -0.12}
        />
      }
    >
      {creating ? (
        <CreateGroupForm
          form={form}
          onChange={setDraft}
          onCreated={(g) => navigate(`/app/groups/${g.id}?invite=new`, { replace: true })}
        />
      ) : (
        group && <ShareLink group={group} justMade={justMade} onDone={close} />
      )}
    </Modal>
  );
}

function titleFor({ creating, justMade, group }) {
  if (creating) return 'Create a group';
  return justMade ? `${group?.name} is ready!` : `Invite to ${group?.name}`;
}
