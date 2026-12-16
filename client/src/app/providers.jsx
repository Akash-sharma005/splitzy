import { useEffect } from 'react';
import { QueryClientProvider, useQueryClient } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { AuthProvider, useAuth } from '../features/auth/AuthContext.jsx';
import { queryClient } from '../lib/queryClient.js';
import { bindSocketToQueries, createSocket } from '../lib/socket.js';

/** Connects Socket.io only while logged in; events trigger TanStack Query refetches. */
function SocketBridge({ children }) {
  const { user } = useAuth();
  const qc = useQueryClient();

  useEffect(() => {
    if (!user) return undefined;
    const socket = createSocket();
    const unbind = bindSocketToQueries(socket, qc);
    socket.connect();
    return () => {
      unbind();
      socket.disconnect();
    };
  }, [user?.id, qc]); // eslint-disable-line react-hooks/exhaustive-deps

  return children;
}

export function Providers({ children }) {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <SocketBridge>{children}</SocketBridge>
      </AuthProvider>
      {import.meta.env.DEV && <ReactQueryDevtools buttonPosition="bottom-left" />}
    </QueryClientProvider>
  );
}
