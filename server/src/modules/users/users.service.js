import bcrypt from 'bcryptjs';
import { MEMBER_STATUSES } from '@splitzy/shared';
import { ApiError } from '../../lib/ApiError.js';
import { hashPassword } from '../auth/auth.service.js';
import { Session } from '../auth/session.model.js';
import { recordAuthEvent } from '../auth/authEvent.model.js';
import { calculateBalances } from '../balances/balances.service.js';
import { Group } from '../groups/group.model.js';
import { User } from './user.model.js';

const EDITABLE = ['name', 'upiId', 'avatarUrl', 'defaultCurrency', 'emailReminders'];

export async function updateProfile(userId, input) {
  const update = Object.fromEntries(EDITABLE.filter((k) => k in input).map((k) => [k, input[k]]));
  const user = await User.findOneAndUpdate({ _id: userId, isDeleted: false }, update, {
    new: true,
    runValidators: true,
  });
  if (!user) throw ApiError.notFound('User');
  return user;
}

/** Changing the password logs out every other device. */
export async function changePassword(userId, { currentPassword, newPassword }, meta = {}) {
  const user = await User.findById(userId).select('+passwordHash');
  if (!user || !(await bcrypt.compare(currentPassword, user.passwordHash))) {
    throw ApiError.badRequest('Current password is incorrect', undefined, 'INVALID_PASSWORD');
  }
  user.passwordHash = await hashPassword(newPassword);
  await user.save();
  await Session.deleteMany({ user: userId });
  await recordAuthEvent('password_changed', { user: userId, email: user.email }, meta);
}

/** What I owe and am owed, added up over all my groups. */
export async function getSummary(userId) {
  const groups = await Group.find({
    members: { $elemMatch: { user: userId, status: MEMBER_STATUSES.ACTIVE } },
  })
    .select('_id')
    .lean();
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

export async function getFriends(_userId) {
  // TODO: people I share active groups with + my net balance with each (across groups).
  throw ApiError.notImplemented('Friends list');
}
