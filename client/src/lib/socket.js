import { io } from 'socket.io-client';
import { SOCKET_EVENTS as E } from '@splitzy/shared';
import { qk } from './queryKeys.js';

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
  const groupChanged = ({ groupId }) =>
    invalidate(
      qk.expenses(groupId),
      qk.balances(groupId),
      qk.budget(groupId),
      qk.groupActivity(groupId),
      qk.groups,
      qk.summary,
    );

  const handlers = {
    [E.EXPENSE_CREATED]: groupChanged,
    [E.EXPENSE_UPDATED]: groupChanged,
    [E.EXPENSE_DELETED]: groupChanged,
    [E.SETTLEMENT_REQUESTED]: () => invalidate(qk.pendingSettlements),
    [E.SETTLEMENT_CONFIRMED]: (p) => {
      groupChanged(p);
      invalidate(qk.settlements(p.groupId));
    },
    [E.SETTLEMENT_REJECTED]: (p) => invalidate(qk.settlements(p.groupId)),
    [E.MEMBER_JOINED]: ({ groupId }) => invalidate(qk.group(groupId), qk.groups),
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
