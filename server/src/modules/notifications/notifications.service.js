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

export async function listNotifications(_userId, _pagination) {
  // TODO: { items, unreadCount }
  throw ApiError.notImplemented('Notifications');
}
export async function markRead(_userId, _notificationId) {
  throw ApiError.notImplemented('Mark notification read');
}
export async function markAllRead(_userId) {
  throw ApiError.notImplemented('Mark all read');
}
