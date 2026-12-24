import { rupees } from '../../../lib/money.js';
import { shortName } from '../../../lib/names.js';
import { CATEGORY_INFO } from './categories.js';
import { dayLabel } from './dates.js';

/**
 * "You" or a short name, for the start of a sentence. `people` are the others it could be
 * mixed up with: two Rahuls get their whole names.
 */
export const nameOf = (person, myId, people) =>
  person.id === myId ? 'You' : shortName(person, people);
/** "you" or a short name, for the middle of one. */
export const nameIn = (person, myId, people) =>
  person.id === myId ? 'you' : shortName(person, people);

/** Everyone who paid or has a share. */
export const peopleIn = (expense) => [expense.paidBy, ...expense.splits.map((s) => s.user)];

/** What an expense did to my balance: lent is positive, borrowed negative, null if not in it. */
export function myPart(expense, myId) {
  const share = expense.splits.find((s) => s.user.id === myId)?.amountPaise;
  const paid = expense.paidBy.id === myId ? expense.amountPaise : 0;
  if (share === undefined && !paid) return null;
  return paid - (share ?? 0);
}

const EVENTS = {
  expense_created: 'added this',
  expense_deleted: 'deleted this',
  expense_restored: 'brought this back',
};

/** One line of an expense's history, like "Priya changed the amount from ₹900 to ₹1,000". */
export function historyLine(entry, people, myId) {
  const who = nameOf(entry.actor, myId, people);
  if (EVENTS[entry.action]) return `${who} ${EVENTS[entry.action]}`;

  const person = (id) => {
    const found = people.find((p) => p.id === id);
    return found ? nameIn(found, myId, people) : 'someone';
  };
  const show = {
    amountPaise: ['the amount', rupees],
    description: ['the name', (v) => `“${v}”`],
    paidBy: ['who paid', person],
    category: ['the category', (v) => CATEGORY_INFO[v]?.label],
    date: ['the date', (v) => dayLabel(v)],
  };
  const told = entry.changes
    .filter((c) => show[c.field])
    .map(({ field, oldValue, newValue }) => {
      const [label, format] = show[field];
      return `${label} from ${format(oldValue)} to ${format(newValue)}`;
    });
  // A new total always changes the shares too, so only mention the split when it stands alone.
  const amountChanged = entry.changes.some((c) => c.field === 'amountPaise');
  if (!amountChanged && entry.changes.some((c) => c.field === 'splits')) told.push('the split');
  return `${who} changed ${told.join(', ') || 'the details'}`;
}
