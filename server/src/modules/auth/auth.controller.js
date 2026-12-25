import { env } from '../../config/env.js';
import { asyncHandler } from '../../lib/asyncHandler.js';
import { ok, created } from '../../lib/respond.js';
import { ApiError } from '../../lib/ApiError.js';
import { ACCESS_COOKIE, REFRESH_COOKIE, SIGNUP_COOKIE } from '../../lib/tokens.js';
import * as authService from './auth.service.js';
import { SIGNUP_HOURS, findPending } from './pendingSignup.model.js';
import * as signupService from './signup.service.js';

export const baseCookie = { httpOnly: true, secure: env.isProd, sameSite: 'lax' };
// Refresh cookie is only ever sent to the auth endpoints.
const refreshCookie = { ...baseCookie, path: '/api/v1/auth' };

export const requestMeta = (req) => ({ ip: req.ip, userAgent: req.get('user-agent') });

export function setAuthCookies(res, { accessToken, refreshToken }) {
  res.cookie(ACCESS_COOKIE, accessToken, { ...baseCookie, maxAge: 15 * 60 * 1000 });
  res.cookie(REFRESH_COOKIE, refreshToken, {
    ...refreshCookie,
    maxAge: env.refreshTokenDays * 24 * 60 * 60 * 1000,
  });
}

function clearAuthCookies(res) {
  res.clearCookie(ACCESS_COOKIE, baseCookie);
  res.clearCookie(REFRESH_COOKIE, refreshCookie);
}

const setSignupCookie = (res, token) =>
  res.cookie(SIGNUP_COOKIE, token, { ...refreshCookie, maxAge: SIGNUP_HOURS * 60 * 60 * 1000 });
const clearSignupCookie = (res) => res.clearCookie(SIGNUP_COOKIE, refreshCookie);

export const signup = asyncHandler(async (req, res) => {
  const { token, email, emailSent } = await signupService.startSignup(req.body);
  setSignupCookie(res, token);
  created(res, { email, emailSent });
});

/** Is this browser in the middle of a signup? So the code page survives a reload. */
export const pendingSignup = asyncHandler(async (req, res) => {
  const pending = await findPending(req.cookies[SIGNUP_COOKIE]);
  ok(res, { email: pending?.email ?? null });
});

/** Before typing or resending a code: sets req.signup. */
export const requireSignup = asyncHandler(async (req, res, next) => {
  req.signup = await findPending(req.cookies[SIGNUP_COOKIE]);
  if (!req.signup) {
    clearSignupCookie(res);
    throw ApiError.badRequest('Please sign up again.', undefined, 'SIGNUP_EXPIRED');
  }
  next();
});

export const resendCode = asyncHandler(async (req, res) => {
  ok(res, await signupService.resendCode(req.signup));
});

export const verifySignup = asyncHandler(async (req, res) => {
  const { user, tokens } = await signupService.finishSignup(
    req.signup,
    req.body.code,
    requestMeta(req),
  );
  clearSignupCookie(res);
  setAuthCookies(res, tokens);
  created(res, { user });
});

/** "Use a different email". The signup itself goes away after a day. */
export const cancelSignup = asyncHandler(async (_req, res) => {
  clearSignupCookie(res);
  ok(res, { cancelled: true });
});

export const login = asyncHandler(async (req, res) => {
  const { user, tokens, signupToken } = await authService.login(req.body, requestMeta(req));
  if (signupToken) {
    setSignupCookie(res, signupToken);
    throw new ApiError(403, 'EMAIL_NOT_VERIFIED', 'Confirm your email to log in.');
  }
  setAuthCookies(res, tokens);
  ok(res, { user });
});

export const refresh = asyncHandler(async (req, res) => {
  try {
    const tokens = await authService.refresh(req.cookies[REFRESH_COOKIE]);
    setAuthCookies(res, tokens);
    ok(res, { refreshed: true });
  } catch (err) {
    if (err.status === 401) clearAuthCookies(res); // not when the database was away for a moment
    throw err;
  }
});

export const logout = asyncHandler(async (req, res) => {
  await authService.logout(req.cookies[REFRESH_COOKIE], requestMeta(req));
  clearAuthCookies(res);
  ok(res, { loggedOut: true });
});

export const logoutAll = asyncHandler(async (req, res) => {
  await authService.logoutAll(req.user.id, requestMeta(req));
  clearAuthCookies(res);
  ok(res, { loggedOut: true });
});

export const sessions = asyncHandler(async (req, res) => {
  ok(res, await authService.getSessions(req.user.id, req.cookies[REFRESH_COOKIE]));
});

export const me = asyncHandler(async (req, res) => {
  ok(res, { user: await authService.getMe(req.user.id) });
});

export const forgotPassword = asyncHandler(async (req, res) => {
  await authService.forgotPassword(req.body, requestMeta(req));
  // Same answer whether or not the account exists.
  ok(res, { sent: true });
});

export const resetPassword = asyncHandler(async (req, res) => {
  await authService.resetPassword(req.body, requestMeta(req));
  clearAuthCookies(res);
  ok(res, { reset: true });
});
