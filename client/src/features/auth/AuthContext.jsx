import { createContext, useContext, useEffect, useMemo } from 'react';
import { useMe } from './hooks.js';
import { onOtherTab } from './lib/tabs.js';

const AuthContext = createContext(null);

/** Thin wrapper over useMe(): the server (via cookie) is the source of truth. */
export function AuthProvider({ children }) {
  const { data: user, isLoading, error, refetch } = useMe();
  const myId = user?.id ?? null;
  useEffect(
    () => onOtherTab((id) => !isLoading && id !== myId && window.location.reload()),
    [isLoading, myId],
  );
  // `error`: we couldn't find out who this is, so don't treat them as logged out.
  const unknown = user === undefined ? error : null;
  const value = useMemo(
    () => ({ user: user ?? null, isLoading, error: unknown, retry: refetch }),
    [user, isLoading, unknown, refetch],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
