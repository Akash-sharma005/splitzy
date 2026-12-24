import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

export const ACCESS_COOKIE = 'access_token';
export const REFRESH_COOKIE = 'refresh_token';
export const SIGNUP_COOKIE = 'signup_token'; // a signup that waits for its emailed code

/** Names its session, so it stops working the moment that device is logged out. */
export function signAccessToken(userId, sessionId) {
  return jwt.sign({ sub: String(userId), sid: String(sessionId) }, env.jwtAccessSecret, {
    expiresIn: env.accessTokenTtl,
  });
}

export function verifyAccessToken(token) {
  return jwt.verify(token, env.jwtAccessSecret);
}

export function signRefreshToken(userId, sessionId) {
  return jwt.sign({ sub: String(userId), sid: String(sessionId) }, env.jwtRefreshSecret, {
    expiresIn: `${env.refreshTokenDays}d`,
  });
}

export function verifyRefreshToken(token) {
  return jwt.verify(token, env.jwtRefreshSecret);
}

/** SHA-256 for storing refresh / invite tokens. Never store the raw token. */
export function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function randomToken(bytes = 32) {
  return crypto.randomBytes(bytes).toString('base64url');
}
