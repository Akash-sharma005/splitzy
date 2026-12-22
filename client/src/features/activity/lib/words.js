import { nameOf } from '../../expenses/lib/words.js';

const SAYS = {
  expense_created: 'added',
  expense_edited: 'changed',
  expense_deleted: 'deleted',
  expense_restored: 'brought back',
  group_created: 'created',
  member_joined: 'joined',
};

/** Who did what to what: { who: 'You', did: 'added', what: 'Dinner' }. */
export function sayActivity(entry, myId) {
  return {
    who: nameOf(entry.actor, myId),
    did: SAYS[entry.action] ?? 'updated',
    what: entry.expense?.description ?? entry.group.name,
  };
}

/** Opens the expense, or the group for everything else. */
export const activityLink = ({ group, expense }) =>
  `/app/groups/${group.id}${expense ? `?expense=${expense.id}` : ''}`;
