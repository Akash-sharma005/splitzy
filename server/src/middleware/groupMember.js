import mongoose from 'mongoose';
import { MEMBER_ROLES, MEMBER_STATUSES } from '@splitzy/shared';
import { ApiError } from '../lib/ApiError.js';
import { asyncHandler } from '../lib/asyncHandler.js';
import { Group } from '../modules/groups/group.model.js';

/**
 * THE most important rule in the app: every /groups/:groupId/... route checks membership.
 * Mounted once for all such routes in routes/index.js, so a module cannot forget it.
 * Sets req.group (the Mongoose doc) and req.membership ({ user, role, status, joinedAt }).
 * Non-members get 404, not 403, so group IDs can't be probed.
 */
export const requireGroupMember = asyncHandler(async (req, _res, next) => {
  const { groupId } = req.params;
  if (!mongoose.isValidObjectId(groupId)) throw ApiError.notFound('Group');

  const group = await Group.findById(groupId);
  const membership = group?.members.find(
    (m) => m.user.equals(req.user.id) && m.status === MEMBER_STATUSES.ACTIVE,
  );
  if (!membership) throw ApiError.notFound('Group');

  req.group = group;
  req.membership = membership;
  next();
});

/** Use after requireGroupMember. */
export function requireGroupAdmin(req, _res, next) {
  if (req.membership?.role !== MEMBER_ROLES.ADMIN) {
    return next(ApiError.forbidden('Only group admins can do this'));
  }
  next();
}
