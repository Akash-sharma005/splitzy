import { pageMeta } from '../../lib/pagination.js';
import { Expense } from '../expenses/expense.model.js';
import { Group, activeGroupsOf, groupNameFor } from '../groups/group.model.js';
import { ActivityLog } from './activityLog.model.js';

/**
 * Append an activity entry. Pass { session } to include it in the caller's transaction.
 * changes: [{ field, oldValue, newValue }]
 */
export async function logActivity(
  { group, actor, action, targetType, targetId, changes = [] },
  { session } = {},
) {
  const [entry] = await ActivityLog.create(
    [{ group, actor, action, targetType, targetId, changes }],
    { session },
  );
  return entry;
}

/** Everything that happened in one group, newest first. */
export async function listGroupActivity(group, userId, pagination) {
  await group.populate('members.user', 'name');
  return listEntries([group], userId, undefined, pagination);
}

/** Everything that happened to one expense, oldest first. */
export async function getExpenseHistory(group, expenseId) {
  const entries = await ActivityLog.find({ group: group._id, targetId: expenseId })
    .sort({ createdAt: 1, _id: 1 })
    .populate('actor', 'name')
    .lean();
  return entries.map((e) => ({
    id: e._id,
    action: e.action,
    actor: { id: e.actor._id, name: e.actor.name },
    changes: e.changes,
    at: e.createdAt,
  }));
}
/** What each filter on the Activity page shows. */
export const KINDS = {
  expenses: ['expense'],
  payments: ['settlement'],
  people: ['group', 'member'],
};

/** Everything that happened in all my groups, newest first. `kind` is one of KINDS, or empty. */
export async function listMyActivity(userId, { kind }, pagination) {
  const groups = await Group.find(activeGroupsOf(userId)).populate('members.user', 'name').lean();
  return listEntries(groups, userId, kind, pagination);
}

async function listEntries(groups, userId, kind, { page, limit, skip }) {
  const filter = { group: { $in: groups.map((g) => g._id) } };
  if (kind) filter.targetType = { $in: KINDS[kind] };

  const [entries, total] = await Promise.all([
    ActivityLog.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit)
      .populate('actor', 'name avatarUrl')
      .lean(),
    ActivityLog.countDocuments(filter),
  ]);
  const expenses = await Expense.find({
    _id: { $in: entries.filter((e) => e.targetType === 'expense').map((e) => e.targetId) },
  })
    .select('description amountPaise')
    .lean();

  const groupById = new Map(groups.map((g) => [String(g._id), g]));
  const expenseById = new Map(expenses.map((e) => [String(e._id), e]));
  const items = entries.map((entry) => {
    const group = groupById.get(String(entry.group));
    const expense = expenseById.get(String(entry.targetId));
    const amount = entry.changes.find((c) => c.field === 'amountPaise');
    // Payments, and changes to a member: the other person. Taken from the entry, as a payment that was taken back is gone.
    const otherId = entry.changes.find((c) => c.field === 'person')?.newValue;
    const role = entry.changes.find((c) => c.field === 'role')?.newValue;
    const other = otherId && group.members.find((m) => String(m.user?._id) === String(otherId));
    return {
      id: entry._id,
      action: entry.action,
      at: entry.createdAt,
      actor: { id: entry.actor._id, name: entry.actor.name, avatarUrl: entry.actor.avatarUrl },
      group: { id: group._id, name: groupNameFor(group, userId), type: group.type },
      ...(expense && {
        expense: { id: expense._id, description: expense.description },
        // What it cost at that moment. An edit only has amounts if it changed them.
        amountPaise:
          amount?.newValue ?? (entry.action === 'expense_edited' ? undefined : expense.amountPaise),
        oldAmountPaise: amount?.oldValue,
      }),
      ...(other && {
        person: { id: other.user._id, name: other.user.name },
        amountPaise: amount?.newValue,
      }),
      ...(role && { role }),
      // What was changed about the group: 'name', 'budgetPaise' or both.
      ...(entry.action === 'group_updated' && { changed: entry.changes.map((c) => c.field) }),
    };
  });
  return { items, meta: pageMeta({ page, limit }, total) };
}
