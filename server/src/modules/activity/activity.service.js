import { ApiError } from '../../lib/ApiError.js';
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

export async function listGroupActivity(_group, _pagination) {
  throw ApiError.notImplemented('Group activity');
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
export async function listMyActivity(_userId, _pagination) {
  // TODO: activity across all groups I'm an active member of.
  throw ApiError.notImplemented('My activity');
}
