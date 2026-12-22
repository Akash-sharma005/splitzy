import { nameIn, nameOf } from '../../expenses/lib/words.js';

const SAYS = {
  expense_created: 'added',
  expense_edited: 'changed',
  expense_deleted: 'deleted',
  expense_restored: 'brought back',
  group_created: 'created',
  member_joined: 'joined',
  settlement_requested: 'paid',
  settlement_confirmed: 'got money from',
  settlement_rejected: 'didn’t get money from',
  settlement_cancelled: 'took back a payment to',
};

/** Who did what to what: { who: 'You', did: 'added', what: 'Dinner' }. */
export function sayActivity(entry, myId) {
  return {
    who: nameOf(entry.actor, myId),
    did: SAYS[entry.action] ?? 'updated',
    what: entry.person
      ? nameIn(entry.person, myId)
      : (entry.expense?.description ?? entry.group.name),
  };
}

/** Opens the expense, or the group for everything else. */
export const activityLink = ({ group, expense }) =>
  `/app/groups/${group.id}${expense ? `?expense=${expense.id}` : ''}`;
