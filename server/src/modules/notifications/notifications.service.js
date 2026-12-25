import { SOCKET_EVENTS } from '@splitzy/shared';
import { ApiError } from '../../lib/ApiError.js';
import { emitToUser } from '../../socket/emit.js';
import { Notification } from './notification.model.js';

/**
 * Store notifications, then (after the write succeeds) push them live.
 * If you pass a transaction session, call emitNotifications() yourself AFTER commit.
 */
export async function createNotifications(items, { session } = {}) {
  const docs = await Notification.insertMany(items, { session });
  if (!session) emitNotifications(docs);
  return docs;
}

export function emitNotifications(docs) {
  for (const doc of docs) emitToUser(doc.user, SOCKET_EVENTS.NOTIFICATION_NEW, doc);
}

/** Newest first, with the unread count for the bell. */
export async function listNotifications(userId, { page, limit, skip }) {
  const [items, total, unreadCount] = await Promise.all([
    Notification.find({ user: userId }).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Notification.countDocuments({ user: userId }),
    Notification.countDocuments({ user: userId, isRead: false }),
  ]);
  return { items, unreadCount, page, limit, total };
}

/** Only the owner can mark their own notification. */
export async function markRead(userId, notificationId) {
  const doc = await Notification.findOneAndUpdate(
    { _id: notificationId, user: userId },
    { isRead: true },
    { returnDocument: 'after' },
  ).lean();
  if (!doc) throw ApiError.notFound('Notification');
  return doc;
}

export async function markAllRead(userId) {
  const { modifiedCount } = await Notification.updateMany(
    { user: userId, isRead: false },
    { isRead: true },
  );
  return { updated: modifiedCount };
}
