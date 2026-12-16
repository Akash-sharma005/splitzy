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
export async function getExpenseHistory(_group, _expenseId) {
  throw ApiError.notImplemented('Expense history');
}
export async function listMyActivity(_userId, _pagination) {
  // TODO: activity across all groups I'm an active member of.
  throw ApiError.notImplemented('My activity');
}
