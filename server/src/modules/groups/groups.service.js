import mongoose from 'mongoose';
import {
  GROUP_TYPES,
  MAX_GROUP_MEMBERS,
  MEMBER_ROLES,
  MEMBER_STATUSES,
  SOCKET_EVENTS,
} from '@splitzy/shared';
import { ApiError } from '../../lib/ApiError.js';
import { hashToken } from '../../lib/tokens.js';
import { emitToGroup, joinUserToGroupRoom } from '../../socket/emit.js';
import { logActivity } from '../activity/activity.service.js';
import { calculateBalances } from '../balances/balances.service.js';
import { createNotifications, emitNotifications } from '../notifications/notifications.service.js';
import { User } from '../users/user.model.js';
import { Group, activeGroupsOf, directKeyFor, firstName, groupNameFor } from './group.model.js';
import { inviteTokenOf, newInvite } from './groups.invite.js';

// Groups, members, invite links, trip budget, direct (2-person) groups.
// Rules from the architecture doc:
//  - Creator becomes admin. Max ~50 members (MAX_GROUP_MEMBERS).
//  - Leave / remove only when that member's balance is ₹0 (balances.service).
//  - Delete only when every balance is ₹0.
//  - Invite link: only its hash + expiry are stored. Any member can share it; an admin can
//    replace it or turn it off.
//  - Joining: logActivity('member_joined') + emit MEMBER_JOINED to group room + joinUserToGroupRoom().
//  - Direct groups: directKeyFor(a, b) is unique, so get-or-create never duplicates.

const isActive = (m) => m.status === MEMBER_STATUSES.ACTIVE;
const MEMBER_FIELDS = 'name avatarUrl';

/** What the app gets for a group. `members` must be populated; people who left are not listed. */
function toGroupView(group, userId) {
  const members = group.members.filter((m) => isActive(m) && m.user);
  return {
    id: group._id,
    name: groupNameFor(group, userId),
    type: group.type,
    budgetPaise: group.budgetPaise ?? null,
    isArchived: group.isArchived,
    createdAt: group.createdAt,
    myRole: members.find((m) => String(m.user._id) === String(userId))?.role,
    members: members.map((m) => ({
      id: m.user._id,
      name: m.user.name,
      avatarUrl: m.user.avatarUrl,
      upiId: m.user.upiId,
      role: m.role,
      joinedAt: m.joinedAt,
    })),
  };
}

/** Creates the group with its first invite link. The creator is the admin. */
export async function createGroup(userId, { name, type, budgetPaise }) {
  if (budgetPaise && type !== GROUP_TYPES.TRIP) {
    throw ApiError.validation([{ field: 'budgetPaise', message: 'Only trips can have a budget' }]);
  }
  const _id = new mongoose.Types.ObjectId();
  await mongoose.connection.transaction(async (session) => {
    await Group.create(
      [
        {
          _id,
          name,
          type,
          budgetPaise: budgetPaise ?? undefined,
          createdBy: userId,
          members: [{ user: userId, role: MEMBER_ROLES.ADMIN }],
          ...newInvite(_id),
        },
      ],
      { session },
    );
    await logActivity(
      { group: _id, actor: userId, action: 'group_created', targetType: 'group', targetId: _id },
      { session },
    );
  });
  joinUserToGroupRoom(userId, _id);
  return getGroup(await Group.findById(_id), userId);
}

/** My groups with my balance in each, newest first. Hidden two-person groups are left out. */
export async function listMyGroups(userId) {
  const groups = await Group.find({
    type: { $ne: GROUP_TYPES.DIRECT },
    ...activeGroupsOf(userId),
  })
    .sort({ createdAt: -1 })
    .populate('members.user', MEMBER_FIELDS)
    .lean();
  const balances = await calculateBalances(groups.map((g) => g._id));
  return groups.map((g) => ({
    ...toGroupView(g, userId),
    myBalancePaise: balances.get(String(g._id))[userId] ?? 0,
  }));
}

export async function getGroup(group, userId) {
  await group.populate('members.user', `${MEMBER_FIELDS} upiId`);
  return toGroupView(group, userId);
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

const NO_LINK = { token: null, expiresAt: null };
const inviteGone = () =>
  new ApiError(404, 'INVITE_INVALID', 'This invite link has expired or was turned off');

function assertInvitable(group) {
  if (group.type === GROUP_TYPES.DIRECT) throw ApiError.badRequest('This group has no invite link');
  if (group.isArchived) throw ApiError.conflict('This group is archived', 'GROUP_ARCHIVED');
}

/** The current link, or nulls when it is off or expired. The app builds the full address. */
export async function getInviteLink(group) {
  const doc = await Group.findById(group._id)
    .select('+inviteTokenHash +inviteSeed inviteExpiresAt isArchived')
    .lean();
  if (doc.isArchived || !doc.inviteTokenHash || doc.inviteExpiresAt <= new Date()) return NO_LINK;
  const token = inviteTokenOf(doc._id, doc.inviteSeed);
  // Doesn't match if the server secret was changed: an admin has to make a new link.
  if (hashToken(token) !== doc.inviteTokenHash) return NO_LINK;
  return { token, expiresAt: doc.inviteExpiresAt };
}

/** Makes a new link. The old one stops working at once. */
export async function resetInviteLink(group) {
  assertInvitable(group);
  await Group.updateOne({ _id: group._id }, newInvite(group._id));
  return getInviteLink(group);
}

export async function disableInviteLink(group) {
  await Group.updateOne(
    { _id: group._id },
    { inviteTokenHash: null, $unset: { inviteSeed: 1, inviteExpiresAt: 1 } },
  );
  return NO_LINK;
}

const byToken = (token) => ({
  inviteTokenHash: hashToken(token),
  inviteExpiresAt: { $gt: new Date() },
  isArchived: false,
});
/** Public, so it only shows what an invited friend needs: first names, no emails or UPI IDs. */
export async function previewInvite(token) {
  const group = await Group.findOne(byToken(token))
    .populate('members.user', 'name')
    .populate('createdBy', 'name')
    .lean();
  if (!group) throw inviteGone();
  const members = group.members.filter((m) => isActive(m) && m.user);
  return {
    name: group.name,
    type: group.type,
    invitedBy: group.createdBy ? firstName(group.createdBy.name) : null,
    memberCount: members.length,
    memberNames: members.slice(0, 5).map((m) => firstName(m.user.name)),
    isFull: members.length >= MAX_GROUP_MEMBERS,
  };
}

/** Safe to call twice: someone already in the group just gets its id back. */
export async function joinByInvite(token, userId) {
  let result;
  let notes;
  await mongoose.connection.transaction(async (session) => {
    notes = []; // the transaction may run again after a clash, so start fresh
    const group = await Group.findOne(byToken(token)).session(session);
    if (!group) throw inviteGone();
    result = { groupId: group._id, alreadyMember: false };

    const mine = group.members.find((m) => m.user.equals(userId));
    if (mine && isActive(mine)) {
      result.alreadyMember = true;
      return;
    }
    const others = group.members.filter(isActive).map((m) => m.user);
    if (others.length >= MAX_GROUP_MEMBERS) {
      throw ApiError.conflict(`This group is full (${MAX_GROUP_MEMBERS} people)`, 'GROUP_FULL');
    }
    if (mine) {
      mine.set({
        status: MEMBER_STATUSES.ACTIVE,
        role: MEMBER_ROLES.MEMBER,
        joinedAt: new Date(),
      });
    } else {
      group.members.push({ user: userId });
    }
    await group.save({ session });
    await logActivity(
      {
        group: group._id,
        actor: userId,
        action: 'member_joined',
        targetType: 'member',
        targetId: userId,
      },
      { session },
    );
    const me = await User.findById(userId).select('name').session(session);
    notes = await createNotifications(
      others.map((user) => ({
        user,
        type: 'member_joined',
        message: `${me.name} joined ${group.name}`,
        link: `/app/groups/${group._id}`,
      })),
      { session },
    );
  });

  if (!result.alreadyMember) {
    joinUserToGroupRoom(userId, result.groupId);
    emitToGroup(result.groupId, SOCKET_EVENTS.MEMBER_JOINED, { groupId: result.groupId, userId });
    emitNotifications(notes);
  }
  return result;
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

/**
 * The hidden group for expenses between two people. Made the first time it is needed, and only
 * for people who already share a group, so nobody can add expenses to a stranger.
 */
export async function getOrCreateDirectGroup(userId, friendId) {
  if (String(userId) === String(friendId)) throw ApiError.badRequest('Pick a friend');
  const directKey = directKeyFor(userId, friendId);
  const existing = await Group.findOne({ directKey });
  if (existing) return getGroup(existing, userId);

  const active = (user) => ({ $elemMatch: { user, status: MEMBER_STATUSES.ACTIVE } });
  const shared = await Group.exists({
    $and: [{ members: active(userId) }, { members: active(friendId) }],
  });
  if (!shared) throw ApiError.notFound('Friend');

  let group;
  try {
    group = await Group.create({
      name: 'Just you two',
      type: GROUP_TYPES.DIRECT,
      directKey,
      createdBy: userId,
      members: [{ user: userId }, { user: friendId }],
    });
  } catch (err) {
    if (err.code !== 11000) throw err; // both of them tapped at the same moment
    group = await Group.findOne({ directKey });
  }
  [userId, friendId].forEach((id) => joinUserToGroupRoom(id, group._id));
  return getGroup(group, userId);
}
