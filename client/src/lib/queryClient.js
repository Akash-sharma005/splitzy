import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query';
import { qk } from './queryKeys.js';

/**
 * Forget everything cached for the old user and mark "me" as logged out. Not qc.clear():
 * that detaches the live "me" query, so the page kept showing the old user after logout.
 */
export function showLoggedOut(qc) {
  qc.setQueryData(qk.me, null);
  forgetData(qc);
}

/** Everything except who I am. */
export const forgetData = (qc) =>
  qc.removeQueries({ predicate: (q) => q.queryKey.length !== 1 || q.queryKey[0] !== qk.me[0] });

/** A 401 that is left after apiClient tried to refresh: this device was logged out elsewhere. */
export function onApiError(error, qc) {
  if (error?.status === 401 && qc.getQueryData(qk.me)) showLoggedOut(qc);
}

export const queryClient = new QueryClient({
  queryCache: new QueryCache({ onError: (error) => onApiError(error, queryClient) }),
  mutationCache: new MutationCache({ onError: (error) => onApiError(error, queryClient) }),
  defaultOptions: {
    // 'always': without internet, say so at once. The default waits silently until it is back.
    mutations: { networkMode: 'always' },
    queries: {
      networkMode: 'always',
      refetchOnReconnect: true,
      staleTime: 30_000,
      retry: (failureCount, error) => error?.status >= 500 && failureCount < 2,
      refetchOnWindowFocus: true,
    },
  },
});
