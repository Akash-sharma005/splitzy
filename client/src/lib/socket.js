import { io } from 'socket.io-client';
import { SOCKET_EVENTS as E } from '@splitzy/shared';
import { qk } from './queryKeys.js';

/** Same origin; the auth cookie is sent with the handshake automatically. */
export function createSocket() {
  return io({ withCredentials: true, autoConnect: false });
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
