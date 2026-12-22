import { asyncHandler } from '../../lib/asyncHandler.js';
import { ok, created } from '../../lib/respond.js';
import * as s from './groups.service.js';

export const create = asyncHandler(async (req, res) =>
  created(res, await s.createGroup(req.user.id, req.body)),
);
export const list = asyncHandler(async (req, res) => ok(res, await s.listMyGroups(req.user.id)));
export const get = asyncHandler(async (req, res) =>
  ok(res, await s.getGroup(req.group, req.user.id)),
);
export const update = asyncHandler(async (req, res) =>
  ok(res, await s.updateGroup(req.group, req.user.id, req.body)),
);
export const archive = asyncHandler(async (req, res) =>
  ok(res, await s.setArchived(req.group, req.user.id, true)),
);
export const unarchive = asyncHandler(async (req, res) =>
  ok(res, await s.setArchived(req.group, req.user.id, false)),
);
export const remove = asyncHandler(async (req, res) =>
  ok(res, await s.deleteGroup(req.group, req.user.id)),
);

export const getInvite = asyncHandler(async (req, res) =>
  ok(res, await s.getInviteLink(req.group)),
);
export const resetInvite = asyncHandler(async (req, res) =>
  ok(res, await s.resetInviteLink(req.group)),
);
export const disableInvite = asyncHandler(async (req, res) =>
  ok(res, await s.disableInviteLink(req.group)),
);
export const previewInvite = asyncHandler(async (req, res) =>
  ok(res, await s.previewInvite(req.params.token)),
);
export const joinInvite = asyncHandler(async (req, res) =>
  ok(res, await s.joinByInvite(req.params.token, req.user.id)),
);

export const setRole = asyncHandler(async (req, res) =>
  ok(res, await s.setMemberRole(req.group, req.user.id, req.params.userId, req.body.role)),
);
export const removeMember = asyncHandler(async (req, res) =>
  ok(res, await s.removeMember(req.group, req.user.id, req.params.userId)),
);
export const leave = asyncHandler(async (req, res) =>
  ok(res, await s.leaveGroup(req.group, req.user.id)),
);

export const direct = asyncHandler(async (req, res) =>
  ok(res, await s.getOrCreateDirectGroup(req.user.id, req.params.friendId)),
);
