import { ApiError } from '../../lib/ApiError.js';

// Groups, members, invite links, trip budget, direct (2-person) groups.
// Rules from the architecture doc:
//  - Creator becomes admin. Max ~50 members (MAX_GROUP_MEMBERS).
//  - Leave / remove only when that member's balance is ₹0 (balances.service).
//  - Delete only when every balance is ₹0.
//  - Invite link: randomToken() → store hashToken() + expiry; admin can reset or turn off.
//  - Joining: logActivity('member_joined') + emit MEMBER_JOINED to group room + joinUserToGroupRoom().
//  - Direct groups: directKeyFor(a, b) is unique, so get-or-create never duplicates.

export async function createGroup(_userId, _input) {
  throw ApiError.notImplemented('Create group');
}
export async function listMyGroups(_userId) {
  // TODO: groups where I'm an active member (exclude type 'direct' or flag them), with my balance in each.
  throw ApiError.notImplemented('List groups');
}
export async function getGroup(_group) {
  // TODO: populate members.user (name, avatarUrl, upiId).
  throw ApiError.notImplemented('Group details');
}
export async function updateGroup(_group, _userId, _input) {
  throw ApiError.notImplemented('Update group');
}
export async function setArchived(_group, _userId, _isArchived) {
  throw ApiError.notImplemented('Archive group');
}
export async function deleteGroup(_group, _userId) {
  throw ApiError.notImplemented('Delete group');
}

export async function resetInviteLink(_group, _userId) {
  // TODO: returns { url, expiresAt }. Only the raw token goes to the client, never stored.
  throw ApiError.notImplemented('Invite link');
}
export async function disableInviteLink(_group, _userId) {
  throw ApiError.notImplemented('Disable invite link');
}
export async function previewInvite(_token) {
  throw ApiError.notImplemented('Invite preview');
}
export async function joinByInvite(_token, _userId) {
  throw ApiError.notImplemented('Join group');
}

export async function setMemberRole(_group, _actorId, _userId, _role) {
  // TODO: never allow removing the last admin.
  throw ApiError.notImplemented('Change member role');
}
export async function removeMember(_group, _actorId, _userId) {
  throw ApiError.notImplemented('Remove member');
}
export async function leaveGroup(_group, _userId) {
  throw ApiError.notImplemented('Leave group');
}

export async function getOrCreateDirectGroup(_userId, _friendId) {
  // TODO: friend must share at least one group with me.
  throw ApiError.notImplemented('Direct expenses');
}
