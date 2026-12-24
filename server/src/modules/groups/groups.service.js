import mongoose from 'mongoose';
import {
  GROUP_TYPES,
  MAX_GROUP_MEMBERS,
  MEMBER_ROLES,
  MEMBER_STATUSES,
  SETTLEMENT_STATUSES,
  SOCKET_EVENTS,
} from '@splitzy/shared';
import { withTransaction } from '../../config/db.js';
import { ApiError } from '../../lib/ApiError.js';
import { hashToken } from '../../lib/tokens.js';
import { emitToGroup, joinUserToGroupRoom, removeUserFromGroupRoom } from '../../socket/emit.js';
import { logActivity } from '../activity/activity.service.js';
import {
  calculateBalances,
  calculateGroupBalances,
  getMemberBalance,
} from '../balances/balances.service.js';
import { createNotifications, emitNotifications } from '../notifications/notifications.service.js';
import { checkBudget } from '../reminders/budgetAlerts.js';
import { Settlement } from '../settlements/settlement.model.js';
import { User } from '../users/user.model.js';
import { Group, activeGroupsOf, directKeyFor, firstName, groupNameFor } from './group.model.js';
import { inviteTokenOf, newInvite } from './groups.invite.js';

// Groups, members, invite links, trip budget, direct (2-person) groups.
// Rules from the architecture doc:
//  - Creator becomes admin. Max ~50 members (MAX_GROUP_MEMBERS).
//  - Leave / remove only when that member's balance is ₹0 (balances.service).
//  - Delete only when every balance is ₹0. It hides the group from everyone, it erases nothing.
//  - A group always has an admin. Every change is logged and saved in one transaction.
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

/** A group from an earlier try whose answer got lost, or null. */
async function savedBefore(userId, { id, name, type = GROUP_TYPES.NORMAL, budgetPaise }) {
  const saved =
    id && (await Group.findOne({ _id: id, createdBy: userId, ...activeGroupsOf(userId) }));
  if (!saved) return null;
  const isSame =
    saved.name === name &&
    saved.type === type &&
    (saved.budgetPaise ?? null) === (budgetPaise ?? null);
  if (!isSame) throw ApiError.alreadySaved(`“${saved.name}”`);
  return getGroup(saved, userId);
}

/**
 * Creates the group with its first invite link. The creator is the admin. Sent again with the
 * same id, because the answer got lost, it gives back the group that was made the first time.
 */
export async function createGroup(userId, input) {
  const { id, name, type, budgetPaise } = input;
  if (budgetPaise && type !== GROUP_TYPES.TRIP) {
    throw ApiError.validation([{ field: 'budgetPaise', message: 'Only trips can have a budget' }]);
  }
  const before = await savedBefore(userId, input);
  if (before) return before;
  const _id = new mongoose.Types.ObjectId(id);
  try {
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
  } catch (err) {
    // Both tries arrived at the same moment: the other one made it.
    const made = err.code === 11000 && (await savedBefore(userId, input));
    if (made) return made;
    throw err;
  }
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

// ---------- managing a group ----------

const memberOf = (group, userId) => group.members.find((m) => m.user.equals(userId) && isActive(m));
const others = (group, ...ids) =>
  group.members
    .filter((m) => isActive(m) && !ids.some((id) => m.user.equals(id)))
    .map((m) => m.user);

/**
 * Every change to a group goes through here. It reads the group again inside the transaction, so
 * two people changing it at the same moment can't break a rule (like leaving no admin). `work`
 * gets { group, session, log, tell }; what it returns is passed on after everything is saved.
 */
async function changeGroup({ _id }, actorId, { admin = false }, work) {
  const { result, notes } = await withTransaction(async (session) => {
    const group = await Group.findById(_id).session(session);
    const me = group && memberOf(group, actorId);
    if (!me) throw ApiError.notFound('Group');
    if (group.type === GROUP_TYPES.DIRECT) {
      throw ApiError.badRequest('This group is just for you two');
    }
    if (admin && me.role !== MEMBER_ROLES.ADMIN) {
      throw ApiError.forbidden('Only group admins can do this');
    }
    const actor = await User.findById(actorId).select('name').session(session).lean();
    const told = [];
    const log = (action, targetType, targetId, changes) =>
      logActivity(
        { group: _id, actor: actorId, action, targetType, targetId, changes },
        { session },
      );
    const tell = async (users, type, message, link = `/app/groups/${_id}`) => {
      if (!users.length) return;
      const items = users.map((user) => ({ user, type, message: message(actor.name), link }));
      told.push(...(await createNotifications(items, { session })));
    };
    return { result: await work({ group, session, log, tell }), notes: told };
  });
  emitToGroup(_id, SOCKET_EVENTS.GROUP_UPDATED, { groupId: _id });
  emitNotifications(notes);
  return result;
}

const person = (id) => ({ field: 'person', newValue: id });
const freshView = async (group, userId) => getGroup(await Group.findById(group._id), userId);

/** Name and trip budget. A budget of null takes it away. */
export async function updateGroup({ _id }, userId, { name, budgetPaise }) {
  await changeGroup({ _id }, userId, { admin: true }, async ({ group, session, log }) => {
    if (group.isArchived) throw ApiError.conflict('This group is archived', 'GROUP_ARCHIVED');
    if (budgetPaise && group.type !== GROUP_TYPES.TRIP) {
      throw ApiError.validation([
        { field: 'budgetPaise', message: 'Only trips can have a budget' },
      ]);
    }
    const changes = [];
    const set = (field, newValue) => {
      const oldValue = group[field] ?? null;
      if (newValue === undefined || newValue === oldValue) return;
      changes.push({ field, oldValue, newValue });
      group.set(field, newValue ?? undefined);
    };
    set('name', name);
    set('budgetPaise', budgetPaise);
    if (!changes.length) return;
    await group.save({ session });
    await log('group_updated', 'group', _id, changes);
  });
  if (budgetPaise) await checkBudget(await Group.findById(_id));
  return freshView({ _id }, userId);
}

/**
 * An archived group takes no new expenses or people. Paying each other back still works, so
 * nobody's money gets stuck. Doing the same one twice changes nothing.
 */
export async function setArchived({ _id }, userId, isArchived) {
  await changeGroup({ _id }, userId, { admin: true }, async ({ group, session, log, tell }) => {
    if (group.isArchived === isArchived) return;
    group.isArchived = isArchived;
    await group.save({ session });
    const action = isArchived ? 'group_archived' : 'group_unarchived';
    await log(action, 'group', _id);
    await tell(
      others(group, userId),
      action,
      (name) => `${name} ${isArchived ? 'archived' : 'brought back'} ${group.name}`,
    );
  });
  return freshView({ _id }, userId);
}

/** Nobody may go while their money is open, or while a payment of theirs waits for a yes. */
async function assertSettled(group, userId, session, words) {
  if (await getMemberBalance(group._id, userId, { session })) {
    throw ApiError.conflict(words.balance, 'BALANCE_NOT_ZERO');
  }
  const waiting = await Settlement.exists({
    group: group._id,
    status: SETTLEMENT_STATUSES.PENDING,
    $or: [{ from: userId }, { to: userId }],
  }).session(session);
  if (waiting) throw ApiError.conflict(words.waiting, 'PAYMENT_PENDING');
}

/**
 * Takes the group away from everyone, once all the money is settled. Nothing is erased: all
 * members are marked as "left" and the link is turned off, so no one can open or join it.
 */
export async function deleteGroup({ _id }, userId) {
  const members = await changeGroup(
    { _id },
    userId,
    { admin: true },
    async ({ group, session, tell }) => {
      const net = await calculateGroupBalances(_id, { session });
      if (Object.values(net).some((paise) => paise !== 0)) {
        throw ApiError.conflict('Everyone has to be settled up first', 'BALANCE_NOT_ZERO');
      }
      const pending = { group: _id, status: SETTLEMENT_STATUSES.PENDING };
      if (await Settlement.exists(pending).session(session)) {
        throw ApiError.conflict('A payment is still waiting for an answer', 'PAYMENT_PENDING');
      }
      await tell(
        others(group, userId),
        'group_deleted',
        (name) => `${name} deleted ${group.name}`,
        '/app/groups',
      );
      const everyone = others(group);
      group.members.forEach((m) => m.set('status', MEMBER_STATUSES.LEFT));
      group.set({ inviteTokenHash: null, inviteSeed: undefined, inviteExpiresAt: undefined });
      await group.save({ session });
      return everyone;
    },
  );
  members.forEach((id) => removeUserFromGroupRoom(id, _id));
  return { id: _id };
}

export async function setMemberRole({ _id }, actorId, userId, role) {
  await changeGroup({ _id }, actorId, { admin: true }, async ({ group, session, log, tell }) => {
    const member = memberOf(group, userId);
    if (!member) throw ApiError.notFound('Member');
    if (member.role === role) return;
    const isAdmin = (m) => isActive(m) && m.role === MEMBER_ROLES.ADMIN;
    if (role !== MEMBER_ROLES.ADMIN && group.members.filter(isAdmin).length === 1) {
      throw ApiError.conflict('A group needs at least one admin', 'LAST_ADMIN');
    }
    const oldValue = member.role;
    member.role = role;
    await group.save({ session });
    await log('member_role_changed', 'member', userId, [
      person(member.user),
      { field: 'role', oldValue, newValue: role },
    ]);
    if (member.user.equals(actorId)) return;
    await tell([member.user], 'member_role_changed', (name) =>
      role === MEMBER_ROLES.ADMIN
        ? `${name} made you an admin of ${group.name}`
        : `You’re no longer an admin of ${group.name}`,
    );
  });
  return freshView({ _id }, actorId);
}

export async function removeMember({ _id }, actorId, userId) {
  if (String(actorId) === String(userId)) throw ApiError.badRequest('Leave the group instead');
  await changeGroup({ _id }, actorId, { admin: true }, async ({ group, session, log, tell }) => {
    const member = memberOf(group, userId);
    if (!member) throw ApiError.notFound('Member');
    await assertSettled(group, userId, session, {
      balance: 'They have to be settled up first',
      waiting: 'One of their payments is still waiting for an answer',
    });
    member.status = MEMBER_STATUSES.LEFT;
    await group.save({ session });
    await log('member_removed', 'member', userId, [person(member.user)]);
    await tell(
      [member.user],
      'member_removed',
      (name) => `${name} removed you from ${group.name}`,
      '/app/groups',
    );
  });
  removeUserFromGroupRoom(userId, _id);
  return freshView({ _id }, actorId);
}

/** If the only admin leaves, whoever has been in the group longest becomes the admin. */
export async function leaveGroup({ _id }, userId) {
  await changeGroup({ _id }, userId, {}, async ({ group, session, log, tell }) => {
    const me = memberOf(group, userId);
    const staying = group.members.filter((m) => isActive(m) && m !== me);
    if (!staying.length) {
      throw ApiError.conflict('You’re the only one here. Delete the group instead', 'LAST_MEMBER');
    }
    await assertSettled(group, userId, session, {
      balance: 'Settle up first, then you can leave',
      waiting: 'One of your payments is still waiting for an answer',
    });
    me.status = MEMBER_STATUSES.LEFT;
    await log('member_left', 'member', userId);

    let heir;
    if (!staying.some((m) => m.role === MEMBER_ROLES.ADMIN)) {
      heir = staying.reduce((a, b) => (b.joinedAt < a.joinedAt ? b : a));
      heir.role = MEMBER_ROLES.ADMIN;
      await log('member_role_changed', 'member', heir.user, [
        person(heir.user),
        { field: 'role', oldValue: MEMBER_ROLES.MEMBER, newValue: MEMBER_ROLES.ADMIN },
      ]);
      await tell(
        [heir.user],
        'member_role_changed',
        (name) => `${name} left ${group.name}. You’re the admin now`,
      );
    }
    await group.save({ session });
    await tell(
      staying.filter((m) => m !== heir).map((m) => m.user),
      'member_left',
      (name) => `${name} left ${group.name}`,
    );
  });
  removeUserFromGroupRoom(userId, _id);
  return { id: _id };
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
