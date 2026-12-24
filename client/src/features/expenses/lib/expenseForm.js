import {
  MAX_EXPENSE_PAISE,
  MAX_SHARES,
  SPLIT_TYPES,
  calculateSplits,
  toPaise,
} from '@splitzy/shared';
import { rupees } from '../../../lib/money.js';
import { newId } from '../../../lib/newId.js';
import { fromDateInput, toDateInput } from './dates.js';

const { EQUAL, EXACT, PERCENT, SHARES } = SPLIT_TYPES;

export const SPLIT_LABELS = [
  [EQUAL, 'Equal'],
  [EXACT, 'Amounts'],
  [PERCENT, 'Percent'],
  [SHARES, 'Shares'],
];

const MAX_TYPED = 11; // enough for ₹10 crore with commas

/** What people type, down to digits, commas, one dot and two decimals. */
export function cleanAmount(text) {
  const [whole, ...rest] = text.replace(/[^\d.,]/g, '').split('.');
  const start = whole.slice(0, MAX_TYPED);
  return rest.length ? `${start}.${rest.join('').replace(/,/g, '').slice(0, 2)}` : start;
}
// "", "," and "." are 0 until a digit is typed.
const paiseOf = (text) => (/\d/.test(text) ? toPaise(text) : 0);
const percentOf = (text) => paiseOf(text) / 100;
const asText = (paise) => rupees(paise).slice(1);

/**
 * The form is plain text and ids, so half-typed values are fine:
 * { id (only when adding), what, category, picked (chose the category by hand), amount, date, paidBy,
 *   splitType, included: [userId], values: { [userId]: text }, version (only when editing) }
 */
export function blankForm(members, myId) {
  return {
    id: newId(), // stays the same when saving is tried again
    what: '',
    category: 'other',
    picked: false,
    amount: '',
    date: toDateInput(new Date()),
    paidBy: myId,
    splitType: EQUAL,
    included: members.map((m) => m.id),
    values: {},
  };
}

export function formFrom(expense) {
  const { splitType, splits } = expense;
  const text = {
    [EXACT]: (s) => asText(s.amountPaise),
    [PERCENT]: (s) => String(s.percent),
    [SHARES]: (s) => String(s.shares),
  }[splitType];
  return {
    what: expense.description,
    category: expense.category,
    picked: true,
    amount: asText(expense.amountPaise),
    date: toDateInput(new Date(expense.date)),
    paidBy: expense.paidBy.id,
    splitType,
    included: splits.map((s) => s.user.id),
    version: expense.version, // the one I saw; the server refuses if someone changed it since
    values: text ? Object.fromEntries(splits.map((s) => [s.user.id, text(s)])) : {},
  };
}

/** Everyone the form can show: the group now, plus people in the expense who have left. */
export function peopleFor(members, expense) {
  const extra = expense ? [expense.paidBy, ...expense.splits.map((s) => s.user)] : [];
  const all = new Map([...members, ...extra].map((p) => [p.id, p]));
  members.forEach((m) => all.set(m.id, m));
  return [...all.values()];
}

const participantsOf = (form, people) =>
  people
    .filter((p) => form.included.includes(p.id))
    .map(({ id }) => {
      const value = form.values[id];
      if (form.splitType === EXACT) return { user: id, amountPaise: paiseOf(value) };
      if (form.splitType === PERCENT) return { user: id, percent: percentOf(value) };
      if (form.splitType === SHARES) return { user: id, shares: Number(value || 0) };
      return { user: id };
    });

/**
 * Where the split stands, using the same calculator as the server.
 * { totalPaise, shares: { [userId]: paise }, ready, note }: `note` says what is left to assign.
 */
export function workOut(form, people) {
  const totalPaise = paiseOf(form.amount);
  const participants = participantsOf(form, people);
  const { splitType } = form;
  let shares = {};
  let note = '';

  if (splitType === EXACT) {
    shares = Object.fromEntries(participants.map((p) => [p.user, p.amountPaise]));
    const left = totalPaise - participants.reduce((sum, p) => sum + p.amountPaise, 0);
    if (left > 0) note = `${rupees(left)} left`;
    if (left < 0) note = `${rupees(-left)} too much`;
  } else if (splitType === PERCENT) {
    const used = participants.reduce((sum, p) => sum + Math.round(p.percent * 100), 0);
    if (used < 10000) note = `${(10000 - used) / 100}% left`;
    if (used > 10000) note = `${(used - 10000) / 100}% too much`;
  } else if (splitType === SHARES && participants.every((p) => !p.shares)) {
    note = 'Give someone a share';
  }
  const ready = !note && totalPaise > 0 && totalPaise <= MAX_EXPENSE_PAISE;
  if (ready) {
    const splits = calculateSplits({ amountPaise: totalPaise, splitType, participants });
    shares = Object.fromEntries(splits.map((s) => [s.user, s.amountPaise]));
  }
  return { totalPaise, shares, ready, note };
}

/** Sensible starting numbers when the way of splitting, or who is in, changes. */
function startValues(form, people) {
  const { splitType } = form;
  const users = people.filter((p) => form.included.includes(p.id)).map((p) => ({ user: p.id }));
  const evenly = (total) =>
    calculateSplits({ amountPaise: total, splitType: EQUAL, participants: users });
  if (splitType === SHARES) {
    return Object.fromEntries(users.map(({ user }) => [user, form.values[user] || '1']));
  }
  if (splitType === PERCENT) {
    return Object.fromEntries(evenly(10000).map((s) => [s.user, String(s.amountPaise / 100)]));
  }
  const total = paiseOf(form.amount);
  if (splitType === EXACT && total > 0) {
    return Object.fromEntries(evenly(total).map((s) => [s.user, asText(s.amountPaise)]));
  }
  return {};
}

export function withSplitType(form, splitType, people) {
  if (splitType === form.splitType) return form;
  const next = { ...form, splitType, values: {} };
  return { ...next, values: startValues(next, people) };
}

/** Puts someone in or out of the split. The last person can't be taken out. */
export function withToggled(form, userId, people) {
  const isIn = form.included.includes(userId);
  const included = isIn ? form.included.filter((id) => id !== userId) : [...form.included, userId];
  if (!included.length) return form;
  const next = { ...form, included };
  return { ...next, values: startValues(next, people) };
}

export function withShares(form, userId, step) {
  const now = Number(form.values[userId] || 0);
  const value = Math.min(MAX_SHARES, Math.max(0, now + step));
  return { ...form, values: { ...form.values, [userId]: String(value) } };
}

/** Checks the form. Returns { body } to send, or { errors } by field. */
export function readExpenseForm(form, people) {
  const { totalPaise, ready, note } = workOut(form, people);
  const description = form.what.trim();
  const errors = {};
  if (!totalPaise) errors.amountPaise = 'Type the amount';
  else if (totalPaise > MAX_EXPENSE_PAISE) errors.amountPaise = 'That’s over ₹10 crore';
  if (!description) errors.description = 'Say what it was for';
  // The calendar has these limits too, but a year can also be typed: "0026".
  if (form.date < '2000-01-01' || form.date > toDateInput(new Date())) {
    errors.date = 'Pick a day up to today';
  }
  if (!ready && note) errors.splits = `The split doesn’t add up: ${note}`;
  if (Object.keys(errors).length) return { errors };
  return {
    body: {
      description,
      category: form.category,
      amountPaise: totalPaise,
      paidBy: form.paidBy,
      date: fromDateInput(form.date),
      splitType: form.splitType,
      splits: participantsOf(form, people),
      ...(form.id && { id: form.id }),
      ...(form.version && { version: form.version }),
    },
  };
}
