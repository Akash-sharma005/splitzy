import { GROUP_TYPES, MEMBER_STATUSES, simplifyDebts } from '@splitzy/shared';
import { ApiError } from '../../lib/ApiError.js';
import { NOBODYS_HASH, checkPassword, hashPassword } from '../../lib/passwords.js';
import { createSession, endAllSessions } from '../auth/auth.service.js';
import { recordAuthEvent } from '../auth/authEvent.model.js';
import { calculateBalances } from '../balances/balances.service.js';
import { Expense } from '../expenses/expense.model.js';
import { Group, activeGroupsOf } from '../groups/group.model.js';
import { User } from './user.model.js';

const EDITABLE = ['name', 'upiId', 'defaultCurrency', 'emailReminders'];

export async function updateProfile(userId, input) {
  const update = Object.fromEntries(EDITABLE.filter((k) => k in input).map((k) => [k, input[k]]));
  const user = await User.findOneAndUpdate({ _id: userId, isDeleted: false }, update, {
    returnDocument: 'after',
    runValidators: true,
  });
  if (!user) throw ApiError.notFound('User');
  return user;
}

/** Logs out every device, then gives this one a new login. Returns its tokens. */
export async function changePassword(userId, { currentPassword, newPassword }, meta = {}) {
  const user = await User.findById(userId).select('+passwordHash');
  if (!user || !(await checkPassword(currentPassword, user.passwordHash ?? NOBODYS_HASH))) {
    throw ApiError.badRequest('Current password is incorrect', undefined, 'INVALID_PASSWORD');
  }
  user.passwordHash = await hashPassword(newPassword);
  user.set({ resetTokenHash: undefined, resetExpiresAt: undefined }); // an emailed link stops working
  await user.save();
  await endAllSessions(userId);
  await recordAuthEvent('password_changed', { user: userId, email: user.email }, meta);
  return createSession(userId, meta.userAgent);
}

/** What I owe and am owed, added up over all my groups. */
export async function getSummary(userId) {
  const groups = await Group.find(activeGroupsOf(userId)).select('_id').lean();
  const balances = await calculateBalances(groups.map((g) => g._id));
  let youOwePaise = 0;
  let youAreOwedPaise = 0;
  for (const net of balances.values()) {
    const mine = net[userId] ?? 0;
    if (mine > 0) youAreOwedPaise += mine;
    else youOwePaise -= mine;
  }
  return { youOwePaise, youAreOwedPaise, netPaise: youAreOwedPaise - youOwePaise };
}

/**
 * Everyone I share a group with, and what is open between us: in total and per group.
 * It adds up the same "who pays whom" payments the group pages show, so the numbers always
 * match. Above zero they owe me, below zero I owe them. Biggest amounts come first.
 */
export async function getFriends(userId) {
  const me = String(userId);
  const groups = await Group.find(activeGroupsOf(userId))
    .sort({ createdAt: -1 })
    .populate('members.user', 'name avatarUrl')
    .lean();
  const ids = groups.map((g) => g._id);
  const directIds = groups.filter((g) => g.type === GROUP_TYPES.DIRECT).map((g) => g._id);
  const [balances, used] = await Promise.all([
    calculateBalances(ids),
    Expense.distinct('group', { group: { $in: directIds }, isDeleted: false }),
  ]);
  const usedDirect = new Set(used.map(String));

  const friends = new Map();
  for (const group of groups) {
    const isDirect = group.type === GROUP_TYPES.DIRECT;
    const transfers = simplifyDebts(balances.get(String(group._id)));
    // Made, but still empty. Money can be open without expenses: one was deleted after paying.
    if (isDirect && !usedDirect.has(String(group._id)) && !transfers.length) continue;

    const mine = new Map();
    for (const { from, to, amountPaise } of transfers) {
      if (to === me) mine.set(from, amountPaise);
      if (from === me) mine.set(to, -amountPaise);
    }
    for (const { user, status } of group.members) {
      const id = String(user?._id);
      const paise = mine.get(id) ?? 0;
      // Someone who left still counts while there is money between us.
      if (!user || id === me || (status !== MEMBER_STATUSES.ACTIVE && !paise)) continue;
      const { name, avatarUrl } = user;
      if (!friends.has(id)) friends.set(id, { id, name, avatarUrl, balancePaise: 0, groups: [] });
      const friend = friends.get(id);
      friend.balancePaise += paise;
      friend.groups.push({
        id: group._id,
        name: isDirect ? 'Just you two' : group.name,
        type: group.type,
        balancePaise: paise,
      });
    }
  }
  return [...friends.values()].sort(
    (a, b) => Math.abs(b.balancePaise) - Math.abs(a.balancePaise) || a.name.localeCompare(b.name),
  );
}
