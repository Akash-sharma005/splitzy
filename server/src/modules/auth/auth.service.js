import mongoose from 'mongoose';
import { env } from '../../config/env.js';
import { ApiError } from '../../lib/ApiError.js';
import { mailMode, sendMail } from '../../config/mailer.js';
import { resetPasswordEmail } from '../../lib/emails/resetPasswordEmail.js';
import { logger } from '../../lib/logger.js';
import { NOBODYS_HASH, checkPassword, hashPassword } from '../../lib/passwords.js';
import {
  hashToken,
  randomToken,
  signAccessToken,
  nextRefreshToken,
  signRefreshToken,
  verifyRefreshToken,
} from '../../lib/tokens.js';
import { disconnectSession, disconnectUser } from '../../socket/emit.js';
import { User } from '../users/user.model.js';
import { deviceName, isPhone } from './deviceName.js';
import { Session } from './session.model.js';
import { recordAuthEvent } from './authEvent.model.js';
import { latestPending, openAgain } from './pendingSignup.model.js';

const RESET_MINUTES = 30;
const REFRESH_MS = env.refreshTokenDays * 24 * 60 * 60 * 1000;
const refreshExpiry = () => new Date(Date.now() + REFRESH_MS);
/** How long a used refresh token gets the same answer again. */
const SAME_ANSWER_MS = 60_000;

/** Logs out every device of someone, at once. */
export async function endAllSessions(userId) {
  await Session.deleteMany({ user: userId });
  disconnectUser(userId);
}

/**
 * `meta` is { ip, userAgent } from the request, used for sessions and the activity record.
 * Someone who still has to type their signup code gets `signupToken` instead of a login.
 */
export async function login({ email, password }, meta = {}) {
  const user = await User.findOne({ email, isDeleted: false }).select('+passwordHash');
  // Same error for "no such user" and "wrong password" so emails can't be probed.
  // It also takes as long, so the time can't tell either.
  const pending = user ? null : await latestPending(email);
  // Someone who only uses Google has no password either.
  const passwordHash = (user ?? pending)?.passwordHash ?? NOBODYS_HASH;
  const matches = await checkPassword(password, passwordHash);
  if (pending && matches) return { signupToken: await openAgain(pending) };
  if (!user || !matches) {
    await recordAuthEvent('login_failed', { user: user?._id, email }, meta);
    throw ApiError.unauthorized('Email or password is incorrect.', 'INVALID_CREDENTIALS');
  }

  const now = new Date();
  user.lastLoginAt = now;
  user.lastActiveAt = now;
  await user.save();
  const tokens = await createSession(user._id, meta.userAgent);
  await recordAuthEvent('login', { user: user._id, email }, meta);
  return { user, tokens };
}

/**
 * Rotate: a used refresh token is replaced, so a stolen old one stops working. For one minute the
 * token that was just replaced gets the same new one again: when the internet drops, the first
 * answer may never have arrived, and that must not log anyone out.
 */
export async function refresh(refreshToken) {
  if (!refreshToken) throw ApiError.unauthorized();
  let payload;
  try {
    payload = verifyRefreshToken(refreshToken);
  } catch {
    throw ApiError.unauthorized('Session expired', 'REFRESH_INVALID');
  }

  const { sub, sid } = payload;
  const session = await Session.findOne({ _id: sid, user: sub });
  const replaced = session && justReplaced(session, refreshToken);
  if (replaced) return { accessToken: signAccessToken(sub, sid), refreshToken: replaced };
  if (!session || session.refreshTokenHash !== hashToken(refreshToken)) {
    // Token is valid but not the current one: possible reuse. Kill the session.
    if (session) await session.deleteOne();
    throw ApiError.unauthorized('Session expired', 'REFRESH_INVALID');
  }

  const expiresAt = refreshExpiry();
  const newRefresh = nextRefreshToken(sub, sid, refreshToken, startOf(expiresAt));
  // Two requests at the same moment: only one replaces it, the other gets the same answer.
  const { modifiedCount } = await Session.updateOne(
    { _id: sid, refreshTokenHash: hashToken(refreshToken) },
    { refreshTokenHash: hashToken(newRefresh), expiresAt },
  );
  if (!modifiedCount) {
    const now = await Session.findById(sid);
    const same = now && justReplaced(now, refreshToken);
    if (!same) throw ApiError.unauthorized('Session expired', 'REFRESH_INVALID');
    return { accessToken: signAccessToken(sub, sid), refreshToken: same };
  }
  // The app refreshes about every 15 minutes while open, so this is a cheap "last seen".
  await User.updateOne({ _id: sub }, { lastActiveAt: new Date() });

  return { accessToken: signAccessToken(sub, sid), refreshToken: newRefresh };
}

/** When a login that ends then was last refreshed. */
const startOf = (expiresAt) => new Date(expiresAt.getTime() - REFRESH_MS);

/** The current token, if it replaced `oldToken` less than a minute ago. */
function justReplaced(session, oldToken) {
  const at = startOf(session.expiresAt);
  if (Date.now() - at.getTime() > SAME_ANSWER_MS) return null;
  const token = nextRefreshToken(session.user, session._id, oldToken, at);
  return hashToken(token) === session.refreshTokenHash ? token : null;
}

export async function logout(refreshToken, meta = {}) {
  if (!refreshToken) return;
  try {
    const { sid, sub } = verifyRefreshToken(refreshToken);
    const { deletedCount } = await Session.deleteOne({ _id: sid });
    disconnectSession(sid);
    if (deletedCount) await recordAuthEvent('logout', { user: sub }, meta);
  } catch {
    // Already invalid: nothing to do.
  }
}

export async function logoutAll(userId, meta = {}) {
  await endAllSessions(userId);
  await recordAuthEvent('logout_all', { user: userId }, meta);
}

/** The devices this person is logged in on, this one first. `refreshToken` tells which one that is. */
export async function getSessions(userId, refreshToken) {
  let current;
  try {
    current = verifyRefreshToken(refreshToken).sid;
  } catch {
    // No login cookie: then no device is marked as this one.
  }
  const sessions = await Session.find({ user: userId, expiresAt: { $gt: new Date() } })
    .sort({ updatedAt: -1 })
    .lean();
  return sessions
    .map((s) => ({
      id: s._id,
      name: deviceName(s.userAgent),
      isPhone: isPhone(s.userAgent),
      isCurrent: String(s._id) === current,
      lastActiveAt: s.updatedAt,
    }))
    .sort((a, b) => b.isCurrent - a.isCurrent);
}

/**
 * Emails a single-use reset link if the account exists. The caller always answers the same
 * way, so this can't be used to find out who has an account. Returns the raw token (or
 * null) only so tests can use it; the controller never sends it back.
 */
export async function forgotPassword({ email }, meta = {}) {
  const user = await User.findOne({ email, isDeleted: false });
  if (!user) return null;

  const token = randomToken(32);
  await User.updateOne(
    { _id: user._id },
    {
      resetTokenHash: hashToken(token),
      resetExpiresAt: new Date(Date.now() + RESET_MINUTES * 60 * 1000),
    },
  );

  const link = `${env.clientUrl}/reset-password/${token}`;
  // Not awaited: waiting only when the account exists would give away that it does.
  sendMail({
    to: user.email,
    ...resetPasswordEmail({ name: user.name, link, minutes: RESET_MINUTES }),
  }).catch((err) =>
    logger.error(
      { err: err.message, email: user.email, mailMode },
      'Could not send password reset email',
    ),
  );
  // No email service in development: print the link so it can be opened by hand.
  if (mailMode === 'log' && !env.isProd && !env.isTest) {
    logger.info({ email: user.email, link }, 'Password reset link (dev only, email not sent)');
  }
  await recordAuthEvent('password_reset_requested', { user: user._id, email: user.email }, meta);
  return token;
}

/** Sets the new password and logs out every device. The token can be used only once. */
export async function resetPassword({ token, newPassword }, meta = {}) {
  const link = {
    resetTokenHash: hashToken(token),
    resetExpiresAt: { $gt: new Date() },
    isDeleted: false,
  };
  // Looked up first, so made-up links don't cost the heavy work of hashing a password.
  const passwordHash = (await User.exists(link)) && (await hashPassword(newPassword));
  // One atomic update: a second use of the same link finds nothing.
  const user =
    passwordHash &&
    (await User.findOneAndUpdate(link, {
      passwordHash,
      hasPassword: true,
      $unset: { resetTokenHash: 1, resetExpiresAt: 1 },
    }));
  if (!user) {
    throw ApiError.badRequest(
      'This link has expired or was already used.',
      undefined,
      'RESET_TOKEN_INVALID',
    );
  }
  await endAllSessions(user._id);
  await recordAuthEvent('password_reset', { user: user._id, email: user.email }, meta);
}

export async function getMe(userId) {
  const user = await User.findOne({ _id: userId, isDeleted: false });
  if (!user) throw ApiError.unauthorized();
  return user;
}

/** Log one device in. */
export async function createSession(userId, userAgent) {
  const sessionId = new mongoose.Types.ObjectId();
  const refreshToken = signRefreshToken(userId, sessionId);
  await Session.create({
    _id: sessionId,
    user: userId,
    refreshTokenHash: hashToken(refreshToken),
    userAgent: userAgent?.slice(0, 200),
    expiresAt: refreshExpiry(),
  });
  return { accessToken: signAccessToken(userId, sessionId), refreshToken };
}
