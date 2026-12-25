import mongoose from 'mongoose';
import { GROUP_TYPES, MEMBER_ROLES, MEMBER_STATUSES, MAX_GROUP_MEMBERS } from '@splitzy/shared';

const { ObjectId } = mongoose.Schema.Types;

// Members are embedded: groups are small (≤ ~50) and are always read with their members.
// A member who leaves keeps status "left" so old expenses still resolve their name.
const memberSchema = new mongoose.Schema(
  {
    user: { type: ObjectId, ref: 'User', required: true },
    role: { type: String, enum: Object.values(MEMBER_ROLES), default: MEMBER_ROLES.MEMBER },
    status: { type: String, enum: Object.values(MEMBER_STATUSES), default: MEMBER_STATUSES.ACTIVE },
    joinedAt: { type: Date, default: Date.now },
  },
  { _id: false },
);

const groupSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    type: { type: String, enum: Object.values(GROUP_TYPES), default: GROUP_TYPES.NORMAL },
    members: {
      type: [memberSchema],
      validate: [
        // People who left stay in the list, but don't take up a place.
        (v) => v.filter((m) => m.status === MEMBER_STATUSES.ACTIVE).length <= MAX_GROUP_MEMBERS,
        `A group can have at most ${MAX_GROUP_MEMBERS} members`,
      ],
    },
    // Direct groups only: sorted user ids "idA_idB", so two people never get two direct groups.
    directKey: String,
    budgetPaise: {
      type: Number,
      validate: { validator: Number.isSafeInteger, message: 'Budget must be in paise' },
    },
    // The link's token is made from inviteSeed + a server secret (see groups.invite.js), so it
    // can be shown again later. The database alone is never enough to work out a link.
    inviteTokenHash: { type: String, default: null, select: false },
    inviteSeed: { type: String, select: false },
    inviteExpiresAt: Date,
    isArchived: { type: Boolean, default: false },
    createdBy: { type: ObjectId, ref: 'User', required: true },
  },
  { timestamps: true },
);

groupSchema.index({ 'members.user': 1 });
groupSchema.index(
  { directKey: 1 },
  { unique: true, partialFilterExpression: { directKey: { $type: 'string' } } },
);
groupSchema.index({ inviteTokenHash: 1 }, { sparse: true });

export const Group = mongoose.model('Group', groupSchema);

export function directKeyFor(userIdA, userIdB) {
  return [String(userIdA), String(userIdB)].sort().join('_');
}

export const firstName = (name) => name.trim().split(/\s+/)[0];

/**
 * The name to show. A hidden two-person group is called after the other person, so it reads
 * "You and Priya Nair" for one and "You and Akash Sharma" for the other. Whole names, because
 * someone can have two friends called Rahul. `members.user` must be populated.
 */
export function groupNameFor(group, userId) {
  if (group.type !== GROUP_TYPES.DIRECT) return group.name;
  const other = group.members.find((m) => m.user && String(m.user._id) !== String(userId));
  return other ? `You and ${other.user.name}` : group.name;
}

/** Groups someone is in right now, two-person ones included. */
export const activeGroupsOf = (userId) => ({
  members: { $elemMatch: { user: userId, status: MEMBER_STATUSES.ACTIVE } },
});

/**
 * The group as it is right now, held until the transaction ends. Everything that moves money
 * starts with this. Otherwise someone could leave, or the group be deleted, at the very moment
 * an expense is saved, and a person who is gone would owe money. Null when `userId` isn't in it.
 */
export const holdGroup = (groupId, userId, session) =>
  Group.findOneAndUpdate(
    { _id: groupId, ...activeGroupsOf(userId) },
    { $set: { updatedAt: new Date() } },
    { returnDocument: 'after', session },
  );
