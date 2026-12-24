import { useCallback, useMemo, useState } from 'react';
import { useLocation, useMatch, useNavigate, useSearchParams } from 'react-router-dom';
import { GROUP_TYPES, MEMBER_ROLES } from '@splitzy/shared';
import { Button } from '../../../components/ui/Button.jsx';
import { Icon } from '../../../components/ui/Icon.jsx';
import { Modal } from '../../../components/ui/Modal.jsx';
import { useMediaQuery } from '../../../hooks/useMediaQuery.js';
import { rupees } from '../../../lib/money.js';
import { useAuth } from '../../auth/AuthContext.jsx';
import { authErrorMessage, blockingError } from '../../auth/lib/errors.js';
import { GroupIsland } from '../../groups/components/GroupIsland.jsx';
import { useGroup, useGroups } from '../../groups/hooks.js';
import { islandPicture } from '../../groups/lib/groupTypes.js';
import { notArchived } from '../../groups/lib/manage.js';
import { toFigures } from '../../groups/lib/people.js';
import { useExpense } from '../hooks.js';
import { blankForm, formFrom, peopleFor, workOut } from '../lib/expenseForm.js';
import { CategoryIcon } from './CategoryIcon.jsx';
import { ExpenseDetail } from './ExpenseDetail.jsx';
import { ExpenseForm } from './ExpenseForm.jsx';
import { ExpenseToast } from './ExpenseToast.jsx';
import { SplitEditor } from './SplitEditor.jsx';

/**
 * The expense pop-up. It is opened by the address, so Back closes it and any button can link:
 *   ?add                                    add an expense (asks which group if there are several)
 *   ?add=<groupId>                          add one to this group
 *   /app/groups/:id?expense=<id>            open one
 *   /app/groups/:id?expense=<id>&edit       change it
 */
export function ExpenseDialog() {
  const [params] = useSearchParams();
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  const pageGroupId = useMatch('/app/groups/:groupId')?.params.groupId;
  const { user } = useAuth();
  const wide = useMediaQuery('(min-width: 860px)');
  const groupsQuery = useGroups();
  const allGroups = groupsQuery.data;
  const groups = notArchived(allGroups); // the others take no new expenses

  const adding = params.has('add');
  const expenseId = (!adding && pageGroupId && params.get('expense')) || undefined;
  const editing = Boolean(expenseId) && params.has('edit');
  const onlyGroup = groups?.length === 1 ? groups[0].id : undefined;
  const pageArchived = allGroups?.some((g) => g.id === pageGroupId && g.isArchived);
  const here = pageArchived ? undefined : pageGroupId;
  const groupId = adding ? params.get('add') || here || onlyGroup : expenseId && pageGroupId;

  const groupQuery = useGroup(groupId);
  const group = groupQuery.data;
  const expenseQuery = useExpense(groupId, expenseId);
  const { data: expense, refetch } = expenseQuery;
  const people = useMemo(() => (group ? peopleFor(group.members, expense) : []), [group, expense]);

  const [draft, setDraft] = useState(null);
  const [splitting, setSplitting] = useState(false);
  const [toast, setToast] = useState(null);
  // Closing, or opening something else, starts fresh next time.
  const [shownFor, setShownFor] = useState(search);
  if (shownFor !== search) {
    setShownFor(search);
    setDraft(null);
    setSplitting(false);
  }

  const start = useMemo(() => {
    if (!group) return null;
    if (adding) return blankForm(group.members, user?.id);
    return editing && expense ? formFrom(expense) : null;
  }, [adding, editing, group, expense, user?.id]);
  const form = draft ?? start;

  const close = () => {
    if (adding || expenseId) navigate(pathname, { replace: true });
  };
  const onSaved = (saved) => {
    setToast({ text: `${saved.description} ${editing ? 'updated' : 'added'}` });
    // Added with one friend: back to that friend, where the new total is.
    const friend =
      adding && group.type === GROUP_TYPES.DIRECT && group.members.find((m) => m.id !== user?.id);
    navigate(friend ? `/app/friends/${friend.id}` : `/app/groups/${groupId}`, { replace: true });
  };
  const onDeleted = (gone) => {
    setToast({ text: `${gone.description} deleted`, groupId, deletedId: gone.id });
    close();
  };
  const clearToast = useCallback(() => setToast(null), []);

  const error =
    blockingError(groupQuery) ||
    blockingError(expenseQuery) ||
    (!groupId && blockingError(groupsQuery));
  const noGroups = adding && !groupId && groups?.length === 0;
  const choosing = adding && !groupId && groups?.length > 1;
  const view = error
    ? 'error'
    : (adding || editing) && group?.isArchived
      ? 'archived'
      : noGroups
        ? 'none'
        : choosing
          ? 'choose'
          : form
            ? splitting
              ? 'split'
              : 'form'
            : expense && group
              ? 'detail'
              : 'loading';

  // On the island: who holds the coin, and who is not part of it.
  const payerId = form ? form.paidBy : expense?.paidBy.id;
  const inIt = form ? form.included : expense?.splits.map((s) => s.user.id);
  const figures = useMemo(() => toFigures(people), [people]);
  const outIds = inIt ? people.map((p) => p.id).filter((id) => !inIt.includes(id)) : undefined;

  const titles = {
    error: 'We couldn’t open this',
    archived: 'This group is archived',
    none: 'Create a group first',
    choose: 'Which group?',
    loading: 'One moment…',
    form: editing ? 'Edit expense' : 'Add expense',
    split: splitting && form && splitTitle(form, people),
    detail: expense && (
      <span className="ex-title">
        <CategoryIcon category={expense.category} size={50} />
        <span>{expense.description}</span>
      </span>
    ),
  };

  return (
    <>
      <Modal
        open={adding || Boolean(expenseId)}
        onClose={close}
        className="gr-modal ex-modal"
        title={titles[view]}
        art={
          <GroupIsland
            type={group?.type ?? groups?.[0]?.type}
            name={group?.name ?? ''}
            people={figures}
            payerId={payerId}
            outIds={outIds}
            lift={wide ? 0 : -0.12}
          />
        }
      >
        {view === 'error' && (
          <div className="gr-side">
            <p>
              {error.status === 404 ? 'It isn’t in your groups any more.' : authErrorMessage(error)}
            </p>
            <Button onClick={close}>Close</Button>
          </div>
        )}
        {view === 'archived' && (
          <div className="gr-side">
            <p>It takes no new expenses. An admin can bring it back.</p>
            <Button onClick={close}>Close</Button>
          </div>
        )}
        {view === 'none' && (
          <div className="gr-side">
            <p>Expenses live inside a group.</p>
            <Button to="?new" replace>
              <Icon name="plus" size={20} />
              Create group
            </Button>
          </div>
        )}
        {view === 'choose' && (
          <div className="gr-side ex-choose">
            {groups.map((g) => (
              <Button key={g.id} variant="secondary" to={`?add=${g.id}`} replace>
                <img src={islandPicture(g.type)} alt="" />
                {g.name}
              </Button>
            ))}
          </div>
        )}
        {view === 'form' && (
          <ExpenseForm
            groupId={groupId}
            people={people}
            myId={user?.id}
            form={form}
            onChange={setDraft}
            expenseId={editing ? expenseId : undefined}
            onSplit={() => setSplitting(true)}
            onSaved={onSaved}
            onReload={async () => {
              await refetch();
              setDraft(null);
            }}
          />
        )}
        {view === 'split' && (
          <SplitEditor
            people={people}
            myId={user?.id}
            form={form}
            onChange={setDraft}
            onDone={() => setSplitting(false)}
          />
        )}
        {view === 'detail' && (
          <ExpenseDetail
            groupId={groupId}
            expense={expense}
            people={people}
            myId={user?.id}
            canChange={
              !group.isArchived &&
              (expense.createdBy.id === user?.id || group.myRole === MEMBER_ROLES.ADMIN)
            }
            onDeleted={onDeleted}
          />
        )}
      </Modal>
      <ExpenseToast toast={toast} onDone={clearToast} />
    </>
  );
}

function splitTitle(form, people) {
  const { totalPaise } = workOut(form, people);
  return totalPaise ? `Split ${rupees(totalPaise)}` : 'Split it';
}
