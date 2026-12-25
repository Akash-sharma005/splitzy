import { useIsMutating, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { forgetData, showLoggedOut } from '../../lib/queryClient.js';
import { qk } from '../../lib/queryKeys.js';
import { authApi } from './api.js';
import { firstCheck } from './lib/firstCheck.js';
import { tellOtherTabs } from './lib/tabs.js';

/** No internet, or a server that is busy or waking up. Says nothing about being logged in. */
const isPassing = ({ status }) => !status || status === 429 || status >= 500;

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
    // Not after a timeout: that was more than a minute already, so say so now.
    retry: (failed, error) => isPassing(error) && !error.timedOut && failed < 2,
  });
}

/** Shows the app for this person, without anything left from who was here before. */
function showLoggedIn(qc, user) {
  forgetData(qc);
  qc.setQueryData(qk.me, user);
  tellOtherTabs(user.id);
}

function leave(qc) {
  showLoggedOut(qc);
  tellOtherTabs(null);
}

/** While this runs, the login page stays open (see GuestRoute). */
const LOGIN = { mutationKey: ['login'] };
export const useIsLoggingIn = () => useIsMutating(LOGIN) > 0;

/**
 * `beforeEnter` (optional) runs after the server said yes but before the app treats you as
 * logged in, so a short success animation can play before the redirect.
 */
export function useLogin({ beforeEnter } = {}) {
  const qc = useQueryClient();
  return useMutation({
    ...LOGIN,
    mutationFn: async (values) => {
      await firstCheck(qc);
      const user = await authApi.login(values);
      await beforeEnter?.(user);
      return user;
    },
    onSuccess: (user) => showLoggedIn(qc, user),
  });
}

const pendingSignup = { queryKey: qk.signup, queryFn: authApi.pendingSignup, retry: false };

/** `data.email` is set while this browser still has to type a signup code. */
export const usePendingSignup = () =>
  useQuery({ ...pendingSignup, staleTime: Infinity, refetchOnWindowFocus: false });

/** After logging in with an email that isn't confirmed: gets the code page ready. */
export function useOpenSignup() {
  const qc = useQueryClient();
  return async () => {
    await qc.cancelQueries({ queryKey: qk.signup }); // asked before there was a code
    return qc.fetchQuery(pendingSignup).catch(() => null);
  };
}

/** Step 1: the form. The server emails a code; there is no account yet. */
export function useSignup() {
  const qc = useQueryClient();
  return useMutation({
    // The optional UPI ID is saved by the server as part of signup.
    mutationFn: async ({ upiId, ...account }) => {
      const user = await firstCheck(qc);
      if (user) return undefined; // already logged in: GuestRoute takes them on
      // An older answer about a waiting code must not replace the one we are about to get.
      await qc.cancelQueries({ queryKey: qk.signup });
      return authApi.signup(upiId ? { ...account, upiId } : account);
    },
    onSuccess: (started) => qc.setQueryData(qk.signup, started),
  });
}

/** Too much time went by: back to the form. */
const startAgain = (qc) => (err) => {
  if (err.code === 'SIGNUP_EXPIRED') qc.setQueryData(qk.signup, { email: null, expired: true });
};

/** Step 2: the code from the email. This makes the account and logs in. */
export function useVerifySignup({ beforeEnter } = {}) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (code) => {
      const user = await authApi.verifySignup(code);
      await beforeEnter?.(user);
      return user;
    },
    onSuccess: (user) => showLoggedIn(qc, user),
    onError: startAgain(qc),
  });
}

export function useResendCode() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: authApi.resendCode, onError: startAgain(qc) });
}

/** "Use a different email". */
export function useCancelSignup() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: authApi.cancelSignup,
    onSettled: () => qc.setQueryData(qk.signup, { email: null }),
  });
}

/** Only when the server said yes: without internet you would still be logged in. */
export function useLogout() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: authApi.logout,
    onSuccess: () => leave(qc),
  });
}

/** Every device, this one too. Only when the server said yes: else the others are still in. */
export function useLogoutAll() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: authApi.logoutAll,
    onSuccess: () => leave(qc),
  });
}

/** Ask for a reset link. The reply is the same whether or not the email has an account. */
export const useForgotPassword = () => useMutation({ mutationFn: authApi.forgotPassword });

/** Set a new password with the token from the email. Every device is logged out. */
export function useResetPassword() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: authApi.resetPassword,
    onSuccess: () => leave(qc),
  });
}
