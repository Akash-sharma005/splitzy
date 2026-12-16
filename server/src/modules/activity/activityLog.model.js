import mongoose from 'mongoose';
import { ACTIVITY_ACTIONS } from '@splitzy/shared';

const { ObjectId, Mixed } = mongoose.Schema.Types;

// Append-only. Never edited or deleted; that is what makes the history trustworthy.
const activityLogSchema = new mongoose.Schema(
  {
    group: { type: ObjectId, ref: 'Group', required: true },
    actor: { type: ObjectId, ref: 'User', required: true },
    action: { type: String, enum: ACTIVITY_ACTIONS, required: true },
    targetType: { type: String, enum: ['expense', 'settlement', 'group', 'member'] },
    targetId: ObjectId,
    changes: [{ _id: false, field: String, oldValue: Mixed, newValue: Mixed }],
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

activityLogSchema.index({ group: 1, createdAt: -1 });
activityLogSchema.index({ targetId: 1, createdAt: 1 });

const refuse = function () {
  throw new Error('Activity logs are append-only');
};
activityLogSchema.pre(
  ['updateOne', 'updateMany', 'findOneAndUpdate', 'deleteOne', 'deleteMany', 'findOneAndDelete'],
  refuse,
);

export const ActivityLog = mongoose.model('ActivityLog', activityLogSchema, 'activityLogs');
