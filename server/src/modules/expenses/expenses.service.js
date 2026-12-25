import {
  BASE_CURRENCY,
  GROUP_TYPES,
  MEMBER_ROLES,
  MEMBER_STATUSES,
  SOCKET_EVENTS,
  SPLIT_TYPES,
  calculateSplits,
  formatPaise,
} from '@splitzy/shared';
import { withTransaction } from '../../config/db.js';
import { ApiError } from '../../lib/ApiError.js';
import { pageMeta } from '../../lib/pagination.js';
import { emitToGroup } from '../../socket/emit.js';
import { logActivity } from '../activity/activity.service.js';
import {
  Group,
  activeGroupsOf,
  firstName,
  groupNameFor,
  holdGroup,
} from '../groups/group.model.js';
import { calculateGroupBalances } from '../balances/balances.service.js';
import { createNotifications, emitNotifications } from '../notifications/notifications.service.js';
import { checkBudget } from '../reminders/budgetAlerts.js';
import { User } from '../users/user.model.js';
import { Expense } from './expense.model.js';

// Rules from the architecture doc:
//  - Every split user and paidBy must be an ACTIVE member of the group.
//  - calculateSplits() from @splitzy/shared decides the shares; they always add up to the total.
//  - Edit: the caller sends the version they saw; if it changed meanwhile → 409 VERSION_CONFLICT.
//  - Edit/delete/restore: creator or group admin only. Delete is soft, restore flips it back.
//  - The expense and its activity entry are saved in ONE transaction; sockets hear after it.
//  - Someone who left at ₹0 stays at ₹0: a change that would open their money again is refused.
//  - After an expense is saved, the trip's budget is checked (reminders/budgetAlerts.js).
// Not built yet: bill photos, other currencies.

const PEOPLE = 'name avatarUrl';
const TRACKED = ['description', 'amountPaise', 'paidBy', 'category', 'date', 'notes'];

const toPerson = (user) => ({ id: user._id, name: user.name, avatarUrl: user.avatarUrl });

/** What the app gets for an expense. paidBy, createdBy and splits.user must be populated. */
function toExpenseView(e) {
  return {
    id: e._id,
    group: e.group,
    description: e.description,
    category: e.category,
    date: e.date,
    amountPaise: e.amountPaise,
    paidBy: toPerson(e.paidBy),
    splitType: e.splitType,
    splits: e.splits.map((s) => ({
      user: toPerson(s.user),
      amountPaise: s.amountPaise,
      percent: s.percent,
      shares: s.shares,
    })),
    notes: e.notes,
    createdBy: toPerson(e.createdBy),
    createdAt: e.createdAt,
    version: e.version,
    isDeleted: e.isDeleted,
  };
}

const populated = (query) =>
  query.populate('paidBy', PEOPLE).populate('createdBy', PEOPLE).populate('splits.user', PEOPLE);

async function viewOf(expenseId) {
  return toExpenseView(await populated(Expense.findById(expenseId)).lean());
}

/** The group, held for this transaction, when this person may still change its expenses. */
async function openGroup({ _id }, userId, session) {
  const group = await holdGroup(_id, userId, session);
  if (!group) throw ApiError.notFound('Group');
  if (group.isArchived) throw ApiError.conflict('This group is archived', 'GROUP_ARCHIVED');
  return group;
}

/** What each person gets back (above zero) or owes for one expense. Nothing when it is deleted. */
function effectOf(expense) {
  const net = new Map();
  if (expense.isDeleted) return net;
  const add = (user, paise) => net.set(String(user), (net.get(String(user)) ?? 0) + paise);
  add(expense.paidBy, expense.amountPaise);
  expense.splits.forEach((s) => add(s.user, -s.amountPaise));
  return net;
}

/** People who left can't open the group any more, so they could never pay or be paid. */
async function assertGoneStaySettled(group, before, after, session) {
  const [was, will] = [effectOf(before), effectOf(after)];
  const changeFor = (id) => (will.get(id) ?? 0) - (was.get(id) ?? 0);
  const gone = group.members
    .filter((m) => m.status !== MEMBER_STATUSES.ACTIVE && changeFor(String(m.user)))
    .map((m) => String(m.user));
  if (!gone.length) return;
  const net = await calculateGroupBalances(group._id, { session });
  const reopened = gone.find((id) => (net[id] ?? 0) + changeFor(id) !== 0);
  if (!reopened) return;
  const person = await User.findById(reopened).select('name').session(session).lean();
  throw ApiError.conflict(
    `${firstName(person.name)} settled up and left, so this can’t change what they paid or owe`,
    'MEMBER_LEFT',
  );
}

function assertRupees({ currency }) {
  if (currency && currency !== BASE_CURRENCY) {
    throw ApiError.validation([{ field: 'currency', message: 'Only rupees work for now' }]);
  }
}

/**
 * Who pays what. People are put in the group's member order first, so leftover paise always go
 * to the same people. Anyone with nothing to pay is not part of the expense. Someone whose 1% of a
 * few paise rounds to ₹0 stays, or the percentages would not add up at the next edit.
 * `alreadyIn` are people from the saved expense: they may have left the group since.
 */
function shareOut(group, { amountPaise, splitType, splits, paidBy }, alreadyIn = []) {
  const order = new Map(group.members.map((m, i) => [String(m.user), i]));
  const allowed = new Set([
    ...group.members.filter((m) => m.status === MEMBER_STATUSES.ACTIVE).map((m) => String(m.user)),
    ...alreadyIn.map(String),
  ]);
  const outsider = (id) => !allowed.has(String(id));
  if (outsider(paidBy)) {
    throw ApiError.validation([{ field: 'paidBy', message: 'This person is not in the group' }]);
  }
  if (splits.some((s) => outsider(s.user))) {
    throw ApiError.validation([{ field: 'splits', message: 'Someone here is not in the group' }]);
  }
  if (splitType === SPLIT_TYPES.EXACT && splits.some((s) => s.amountPaise === undefined)) {
    throw ApiError.validation([{ field: 'splits', message: 'Everyone needs an amount' }]);
  }
  const participants = splits
    .map((s) => ({ ...s, user: String(s.user) }))
    .sort((a, b) => order.get(a.user) - order.get(b.user));
  return calculateSplits({ amountPaise, splitType, participants }).filter(
    (s) => s.amountPaise > 0 || s.percent > 0 || s.shares > 0,
  );
}

/** Tells everyone who paid or has a share, except the person who did it. */
async function notifyInvolved({ group, actorId, type, verb, expense, people }, { session }) {
  const actor = await User.findById(actorId).select('name').session(session).lean();
  const others = new Set(people.map(String));
  others.delete(String(actorId));
  if (!others.size) return [];
  const amount = formatPaise(expense.amountPaise).replace(/\.00$/, '');
  const where = group.type === GROUP_TYPES.DIRECT ? 'with you' : `in ${group.name}`;
  return createNotifications(
    [...others].map((user) => ({
      user,
      type,
      message: `${actor.name} ${verb} ${expense.description} (${amount}) ${where}`,
      link: `/app/groups/${group._id}?expense=${expense._id}`,
    })),
    { session },
  );
}

const involved = (e) => [e.paidBy, ...e.splits.map((s) => s.user)];

function announce(event, group, expenseId, notes) {
  emitToGroup(group._id, event, { groupId: group._id, expenseId });
  emitNotifications(notes);
}

/** This expense from an earlier try whose answer got lost, or null. */
async function savedBefore(group, userId, input, session) {
  const mine = { _id: input.id, group: group._id, createdBy: userId };
  const saved = input.id && (await Expense.findOne(mine).session(session));
  if (!saved) return null;
  const now = { ...input, category: input.category ?? 'other' };
  const isSame =
    !saved.isDeleted &&
    ['description', 'category', 'paidBy', 'amountPaise', 'splitType'].every((f) =>
      same(saved[f], now[f]),
    ) &&
    (!input.date || same(saved.date, input.date)) &&
    sameSplits(saved.splits, shareOut(group, input, involved(saved)));
  if (!isSame) {
    const amount = formatPaise(saved.amountPaise).replace(/\.00$/, '');
    throw ApiError.alreadySaved(`“${saved.description}” for ${amount}`);
  }
  return saved;
}

export async function createExpense({ _id }, userId, input) {
  assertRupees(input);
  const { id, description, category, date, notes, paidBy, amountPaise, splitType } = input;

  const { group, expense, sent } = await withTransaction(async (session) => {
    const group = await openGroup({ _id }, userId, session);
    const before = await savedBefore(group, userId, input, session);
    if (before) return { expense: before };
    const splits = shareOut(group, input);
    const [doc] = await Expense.create(
      [
        {
          ...(id && { _id: id }),
          group: group._id,
          description,
          category,
          date,
          notes,
          paidBy,
          amountPaise,
          splitType,
          splits,
          createdBy: userId,
        },
      ],
      { session },
    );
    await logActivity(
      {
        group: group._id,
        actor: userId,
        action: 'expense_created',
        targetType: 'expense',
        targetId: doc._id,
        changes: [{ field: 'amountPaise', newValue: amountPaise }],
      },
      { session },
    );
    const told = await notifyInvolved(
      {
        group,
        actorId: userId,
        type: 'expense_added',
        verb: 'added',
        expense: doc,
        people: involved(doc),
      },
      { session },
    );
    return { group, expense: doc, sent: told };
  });

  if (sent) {
    announce(SOCKET_EVENTS.EXPENSE_CREATED, group, expense._id, sent);
    await checkBudget(group);
  }
  return viewOf(expense._id);
}

/** Newest day first; on the same day, the one added last comes first. */
export async function listExpenses(group, { category, paidBy, from, to }, { page, limit, skip }) {
  const filter = { group: group._id, isDeleted: false };
  if (category) filter.category = category;
  if (paidBy) filter.paidBy = paidBy;
  if (from || to) filter.date = { ...(from && { $gte: from }), ...(to && { $lte: to }) };

  const [items, total] = await Promise.all([
    populated(Expense.find(filter))
      .sort({ date: -1, createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Expense.countDocuments(filter),
  ]);
  return { items: items.map(toExpenseView), meta: pageMeta({ page, limit }, total) };
}

/** The newest expenses from all my groups, each with its group's name. */
export async function listMyExpenses(userId, { page, limit, skip }) {
  const groups = await Group.find(activeGroupsOf(userId)).populate('members.user', 'name').lean();
  const filter = { group: { $in: groups.map((g) => g._id) }, isDeleted: false };
  const [items, total] = await Promise.all([
    populated(Expense.find(filter))
      .sort({ date: -1, createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Expense.countDocuments(filter),
  ]);
  const byId = new Map(groups.map((g) => [String(g._id), g]));
  return {
    items: items.map((e) => {
      const group = byId.get(String(e.group));
      return {
        ...toExpenseView(e),
        group: { id: group._id, name: groupNameFor(group, userId), type: group.type },
      };
    }),
    meta: pageMeta({ page, limit }, total),
  };
}

/** Deleted expenses can still be opened, so they can be restored. */
export async function getExpense(group, expenseId) {
  const expense = await populated(Expense.findOne({ _id: expenseId, group: group._id })).lean();
  if (!expense) throw ApiError.notFound('Expense');
  return toExpenseView(expense);
}

async function findToChange({ _id }, userId, expenseId, session) {
  const group = await openGroup({ _id }, userId, session);
  const expense = await Expense.findOne({ _id: expenseId, group: _id }).session(session);
  if (!expense) throw ApiError.notFound('Expense');
  const { role } = group.members.find((m) => m.user.equals(userId));
  if (role !== MEMBER_ROLES.ADMIN && !expense.createdBy.equals(userId)) {
    throw ApiError.forbidden('Only the person who added this, or a group admin, can change it');
  }
  return { group, expense };
}

const same = (a, b) => String(a?.getTime?.() ?? a ?? '') === String(b?.getTime?.() ?? b ?? '');
const plainSplits = (splits) =>
  splits.map(({ user, amountPaise }) => ({ user: String(user), amountPaise }));
const sameSplits = (a, b) => JSON.stringify(plainSplits(a)) === JSON.stringify(plainSplits(b));

function changesBetween(before, after) {
  const changes = TRACKED.filter((f) => !same(before[f], after[f])).map((field) => ({
    field,
    oldValue: before[field],
    newValue: after[field],
  }));
  if (!sameSplits(before.splits, after.splits)) {
    changes.push({
      field: 'splits',
      oldValue: plainSplits(before.splits),
      newValue: plainSplits(after.splits),
    });
  }
  return changes;
}

const editedMeanwhile = () =>
  ApiError.conflict('Someone else edited this expense', 'VERSION_CONFLICT');

export async function updateExpense(group, { user: actorId }, expenseId, input) {
  assertRupees(input);

  const notes = await withTransaction(async (session) => {
    const { group: now, expense } = await findToChange(group, actorId, expenseId, session);
    if (expense.isDeleted) throw ApiError.conflict('This expense was deleted', 'EXPENSE_DELETED');
    // My own change from a moment ago, sent again because the answer got lost, is fine.
    const mineAgain =
      expense.version === input.version + 1 && expense.updatedBy?.equals(actorId) === true;
    if (expense.version !== input.version && !mineAgain) throw editedMeanwhile();

    const before = expense.toObject();
    const next = { ...before };
    for (const field of [...TRACKED, 'splitType', 'splits']) {
      if (input[field] !== undefined) next[field] = input[field];
    }
    if (next.splitType !== before.splitType && !input.splits) {
      throw ApiError.validation([{ field: 'splits', message: 'Send how it is split' }]);
    }
    next.splits = shareOut(now, next, involved(before));
    await assertGoneStaySettled(now, before, next, session);

    const changes = changesBetween(before, next);
    if (!changes.length && next.splitType === before.splitType) return null;
    if (mineAgain) throw editedMeanwhile();

    for (const field of [...TRACKED, 'splitType', 'splits']) expense.set(field, next[field]);
    expense.updatedBy = actorId;
    expense.version += 1;
    await expense.save({ session });
    await logActivity(
      {
        group: group._id,
        actor: actorId,
        action: 'expense_edited',
        targetType: 'expense',
        targetId: expense._id,
        changes,
      },
      { session },
    );
    return notifyInvolved(
      {
        group,
        actorId,
        type: 'expense_edited',
        verb: 'changed',
        expense,
        people: [...involved(before), ...involved(expense)],
      },
      { session },
    );
  });

  if (notes) {
    announce(SOCKET_EVENTS.EXPENSE_UPDATED, group, expenseId, notes);
    await checkBudget(group);
  }
  return viewOf(expenseId);
}

/** Delete and restore. Doing the same one twice changes nothing. */
async function setDeleted(group, { user: actorId }, expenseId, isDeleted) {
  const notes = await withTransaction(async (session) => {
    const { group: now, expense } = await findToChange(group, actorId, expenseId, session);
    if (expense.isDeleted === isDeleted) return null;
    const before = expense.toObject();
    await assertGoneStaySettled(now, before, { ...before, isDeleted }, session);
    expense.set({
      isDeleted,
      deletedAt: isDeleted ? new Date() : undefined,
      deletedBy: isDeleted ? actorId : undefined,
      version: expense.version + 1, // an edit form opened before this must not save over it
    });
    await expense.save({ session });
    await logActivity(
      {
        group: group._id,
        actor: actorId,
        action: isDeleted ? 'expense_deleted' : 'expense_restored',
        targetType: 'expense',
        targetId: expense._id,
      },
      { session },
    );
    return notifyInvolved(
      {
        group,
        actorId,
        type: isDeleted ? 'expense_deleted' : 'expense_added',
        verb: isDeleted ? 'deleted' : 'restored',
        expense,
        people: involved(expense),
      },
      { session },
    );
  });
  if (notes) {
    const event = isDeleted ? SOCKET_EVENTS.EXPENSE_DELETED : SOCKET_EVENTS.EXPENSE_UPDATED;
    announce(event, group, expenseId, notes);
    if (!isDeleted) await checkBudget(group);
  }
  return viewOf(expenseId);
}

export const deleteExpense = (group, membership, id) => setDeleted(group, membership, id, true);
export const restoreExpense = (group, membership, id) => setDeleted(group, membership, id, false);

export async function attachBill(_group, _userId, _expenseId, _file) {
  // TODO: uploadImage(file.buffer) from config/cloudinary.js; store url + publicId; delete the old one.
  throw ApiError.notImplemented('Upload bill photo');
}
export async function removeBill(_group, _membership, _expenseId) {
  throw ApiError.notImplemented('Remove bill photo');
}
