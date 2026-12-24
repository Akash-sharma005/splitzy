import { useEffect, useState } from 'react';
import { QueryClientProvider, useQueryClient } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { AuthProvider, useAuth } from '../features/auth/AuthContext.jsx';
import { HideDevtoolsContext } from './devtoolsVisibility.js';
import { queryClient } from '../lib/queryClient.js';
import { refreshSession } from '../lib/apiClient.js';
import { qk } from '../lib/queryKeys.js';
import { bindSocketToQueries, createSocket, keepSocketAuthed } from '../lib/socket.js';

/**
 * Connects Socket.io only while logged in; events trigger TanStack Query refetches.
 * If the access cookie expired, the socket refreshes it and reconnects.
 */
function SocketBridge({ children }) {
  const { user } = useAuth();
  const qc = useQueryClient();

  useEffect(() => {
    if (!user) return undefined;
    const socket = createSocket();
    const unbind = bindSocketToQueries(socket, qc);
    const unauth = keepSocketAuthed(socket, () =>
      refreshSession().catch((err) => {
        // This device was logged out somewhere else: find that out now, not at the next tap.
        qc.invalidateQueries({ queryKey: qk.me, exact: true });
        throw err;
      }),
    );
    socket.connect();
    return () => {
      unbind();
      unauth();
      socket.disconnect();
    };
  }, [user?.id, qc]); // eslint-disable-line react-hooks/exhaustive-deps

  return children;
}

export function Providers({ children }) {
  const [devtoolsHidden, setDevtoolsHidden] = useState(false);
  return (
    <QueryClientProvider client={queryClient}>
      <HideDevtoolsContext.Provider value={setDevtoolsHidden}>
        <AuthProvider>
          <SocketBridge>{children}</SocketBridge>
        </AuthProvider>
      </HideDevtoolsContext.Provider>
      {import.meta.env.DEV && !devtoolsHidden && (
        <ReactQueryDevtools buttonPosition="bottom-left" />
      )}
    </QueryClientProvider>
  );
}
