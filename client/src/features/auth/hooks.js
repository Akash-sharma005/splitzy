import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { qk } from '../../lib/queryKeys.js';
import { authApi } from './api.js';

/** Current user, or null when logged out (401 is not an error here). */
export function useMe() {
  return useQuery({
    queryKey: qk.me,
    queryFn: () =>
      authApi.me().catch((err) => {
        if (err.status === 401) return null;
        throw err;
      }),
    staleTime: 5 * 60_000,
    retry: false,
  });
}

/**
 * Forget everything cached for the old user and mark "me" as logged out. Not qc.clear():
 * that detaches the live "me" query, so the page kept showing the old user after logout.
 */
function showLoggedOut(qc) {
  qc.setQueryData(qk.me, null);
  qc.removeQueries({ predicate: (q) => q.queryKey.length !== 1 || q.queryKey[0] !== qk.me[0] });
}

/**
 * `beforeEnter` (optional) runs after the server said yes but before the app treats you as
 * logged in, so a short success animation can play before the redirect.
 */
export function useLogin({ beforeEnter } = {}) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (values) => {
      const user = await authApi.login(values);
      await beforeEnter?.(user);
      return user;
    },
    onSuccess: (user) => qc.setQueryData(qk.me, user),
  });
}

export function useSignup({ beforeEnter } = {}) {
  const qc = useQueryClient();
  return useMutation({
    // The optional UPI ID is saved by the server as part of signup.
    mutationFn: async ({ upiId, ...account }) => {
      const user = await authApi.signup(upiId ? { ...account, upiId } : account);
      await beforeEnter?.(user);
      return user;
    },
    onSuccess: (user) => qc.setQueryData(qk.me, user),
  });
}

export function useLogout() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: authApi.logout,
    onSettled: () => showLoggedOut(qc),
  });
}

/** Every device, this one too. Only when the server said yes: else the others are still in. */
export function useLogoutAll() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: authApi.logoutAll,
    onSuccess: () => showLoggedOut(qc),
  });
}

/** Ask for a reset link. The reply is the same whether or not the email has an account. */
export const useForgotPassword = () => useMutation({ mutationFn: authApi.forgotPassword });

/** Set a new password with the token from the email. Every device is logged out. */
export function useResetPassword() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: authApi.resetPassword,
    onSuccess: () => showLoggedOut(qc),
  });
}
