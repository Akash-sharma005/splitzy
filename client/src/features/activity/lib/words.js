import { nameIn, nameOf } from '../../expenses/lib/words.js';

const SAYS = {
  expense_created: 'added',
  expense_edited: 'changed',
  expense_deleted: 'deleted',
  expense_restored: 'brought back',
  group_created: 'created',
  group_archived: 'archived',
  group_unarchived: 'brought back',
  member_joined: 'joined',
  member_left: 'left',
  member_removed: 'removed',
  settlement_requested: 'paid',
  settlement_confirmed: 'got money from',
  settlement_rejected: 'didn’t get money from',
  settlement_cancelled: 'took back a payment to',
};

/** Entries that need more than one word: [did, end]. */
function special({ action, role, changed }) {
  if (action === 'member_role_changed') {
    return role === 'admin' ? ['made', 'an admin'] : ['removed', 'as an admin'];
  }
  if (action !== 'group_updated') return [SAYS[action] ?? 'updated'];
  return [changed?.includes('name') ? 'renamed' : 'changed the budget of'];
}

/**
 * Who did what to what: { who: 'You', did: 'added', what: 'Dinner' }, sometimes with an `end`.
 * `people` is everyone I know, to tell two Rahuls apart.
 */
export function sayActivity(entry, myId, people) {
  const [did, end] = special(entry);
  return {
    who: nameOf(entry.actor, myId, people),
    did,
    what: entry.person
      ? nameIn(entry.person, myId, people)
      : (entry.expense?.description ?? entry.group.name),
    end,
  };
}

/** Opens the expense, or the group for everything else. */
export const activityLink = ({ group, expense }) =>
  `/app/groups/${group.id}${expense ? `?expense=${expense.id}` : ''}`;
