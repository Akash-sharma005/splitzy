import mongoose from 'mongoose';
import { NOTIFICATION_TYPES } from '@splitzy/shared';

const NINETY_DAYS = 90 * 24 * 60 * 60;

const notificationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    type: { type: String, enum: NOTIFICATION_TYPES, required: true },
    message: { type: String, required: true },
    link: String,
    isRead: { type: Boolean, default: false },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

notificationSchema.index({ user: 1, isRead: 1, createdAt: -1 });
notificationSchema.index({ createdAt: 1 }, { expireAfterSeconds: NINETY_DAYS });

export const Notification = mongoose.model('Notification', notificationSchema);
