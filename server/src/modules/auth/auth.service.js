import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { env } from '../../config/env.js';
import { ApiError } from '../../lib/ApiError.js';
import {
  hashToken,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from '../../lib/tokens.js';
import { User } from '../users/user.model.js';
import { Session } from './session.model.js';

const BCRYPT_ROUNDS = 12;
const refreshExpiry = () => new Date(Date.now() + env.refreshTokenDays * 24 * 60 * 60 * 1000);

export const hashPassword = (password) => bcrypt.hash(password, BCRYPT_ROUNDS);

export async function signup({ name, email, password }, { userAgent } = {}) {
  const existing = await User.exists({ email });
  if (existing) throw ApiError.conflict('An account with this email already exists', 'EMAIL_TAKEN');

  const user = await User.create({ name, email, passwordHash: await hashPassword(password) });
  const tokens = await createSession(user._id, userAgent);
  return { user, tokens };
}

export async function login({ email, password }, { userAgent } = {}) {
  const user = await User.findOne({ email, isDeleted: false }).select('+passwordHash');
  // Same error for "no such user" and "wrong password" so emails can't be probed.
  const valid = user && (await bcrypt.compare(password, user.passwordHash));
  if (!valid) throw ApiError.unauthorized('Incorrect email or password', 'INVALID_CREDENTIALS');

  const tokens = await createSession(user._id, userAgent);
  return { user, tokens };
}

/** Rotate: a used refresh token is replaced, so a stolen old one stops working. */
export async function refresh(refreshToken) {
  if (!refreshToken) throw ApiError.unauthorized();
  let payload;
  try {
    payload = verifyRefreshToken(refreshToken);
  } catch {
    throw ApiError.unauthorized('Session expired', 'REFRESH_INVALID');
  }

  const session = await Session.findOne({ _id: payload.sid, user: payload.sub });
  if (!session || session.refreshTokenHash !== hashToken(refreshToken)) {
    // Token is valid but not the current one: possible reuse. Kill the session.
    if (session) await session.deleteOne();
    throw ApiError.unauthorized('Session expired', 'REFRESH_INVALID');
  }

  const newRefresh = signRefreshToken(payload.sub, session._id);
  session.refreshTokenHash = hashToken(newRefresh);
  session.expiresAt = refreshExpiry();
  await session.save();

  return { accessToken: signAccessToken(payload.sub), refreshToken: newRefresh };
}

export async function logout(refreshToken) {
  if (!refreshToken) return;
  try {
    const { sid } = verifyRefreshToken(refreshToken);
    await Session.deleteOne({ _id: sid });
  } catch {
    // Already invalid: nothing to do.
  }
}

export async function logoutAll(userId) {
  await Session.deleteMany({ user: userId });
}

export async function getMe(userId) {
  const user = await User.findOne({ _id: userId, isDeleted: false });
  if (!user) throw ApiError.unauthorized();
  return user;
}

async function createSession(userId, userAgent) {
  const sessionId = new mongoose.Types.ObjectId();
  const refreshToken = signRefreshToken(userId, sessionId);
  await Session.create({
    _id: sessionId,
    user: userId,
    refreshTokenHash: hashToken(refreshToken),
    userAgent: userAgent?.slice(0, 200),
    expiresAt: refreshExpiry(),
  });
  return { accessToken: signAccessToken(userId), refreshToken };
}
