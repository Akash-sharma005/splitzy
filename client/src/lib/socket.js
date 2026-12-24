import { io } from 'socket.io-client';
import { SOCKET_EVENTS as E } from '@splitzy/shared';
import { AFTER_EXPENSE, AFTER_GROUP, AFTER_JOIN, AFTER_PAYMENT, qk } from './queryKeys.js';

/**
 * Same origin; the auth cookie is sent with the handshake automatically.
 * In production the app is on Vercel, which forwards /socket.io to the server but cannot
 * forward WebSockets, so we use long-polling there.
 */
export function createSocket() {
  return io({
    withCredentials: true,
    autoConnect: false,
    // Vercel forwards /socket.io but not /socket.io/ (it sends the web page instead).
    ...(import.meta.env.PROD && { transports: ['polling'], addTrailingSlash: false }),
  });
}

/**
 * Events don't carry data we render directly: they tell TanStack Query what to refetch.
 * Returns an unsubscribe function.
 */
export function bindSocketToQueries(socket, queryClient) {
  const invalidate = (...keys) =>
    keys.forEach((queryKey) => queryClient.invalidateQueries({ queryKey }));
  const moneyChanged = () => invalidate(...AFTER_EXPENSE);
  const paymentChanged = () => invalidate(...AFTER_PAYMENT);

  const handlers = {
    [E.EXPENSE_CREATED]: moneyChanged,
    [E.EXPENSE_UPDATED]: moneyChanged,
    [E.EXPENSE_DELETED]: moneyChanged,
    [E.SETTLEMENT_REQUESTED]: paymentChanged,
    [E.SETTLEMENT_CONFIRMED]: paymentChanged,
    [E.SETTLEMENT_REJECTED]: paymentChanged,
    [E.SETTLEMENT_CANCELLED]: paymentChanged,
    [E.MEMBER_JOINED]: () => invalidate(...AFTER_JOIN),
    [E.GROUP_UPDATED]: () => invalidate(...AFTER_GROUP),
    [E.BUDGET_ALERT]: ({ groupId }) => invalidate(qk.budget(groupId)),
    [E.NOTIFICATION_NEW]: () => invalidate(qk.notifications),
  };

  Object.entries(handlers).forEach(([event, fn]) => socket.on(event, fn));
  // Missed events while offline: refetch everything on reconnect.
  const onReconnect = () => queryClient.invalidateQueries();
  socket.io.on('reconnect', onReconnect);

  return () => {
    Object.entries(handlers).forEach(([event, fn]) => socket.off(event, fn));
    socket.io.off('reconnect', onReconnect);
  };
}

/**
 * The socket proves who you are with the 15-minute access cookie. When it reconnects after
 * that cookie expired, the server refuses it; refresh the cookie once and connect again.
 * If the refresh fails the session is over, so stay disconnected. Returns an unsubscribe.
 */
export function keepSocketAuthed(socket, refresh) {
  let retried = false;
  const onError = async (err) => {
    if (err?.message !== 'UNAUTHORIZED' || retried) return;
    retried = true;
    try {
      await refresh();
      socket.connect();
    } catch {
      // Logged out: the next API call sends the user to the login page.
    }
  };
  const onConnect = () => {
    retried = false;
  };
  socket.on('connect_error', onError);
  socket.on('connect', onConnect);
  return () => {
    socket.off('connect_error', onError);
    socket.off('connect', onConnect);
  };
}
