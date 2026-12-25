import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { env } from '../../config/env.js';
import { randomToken } from '../../lib/tokens.js';
import { User } from '../users/user.model.js';
import { createSession, endAllSessions } from './auth.service.js';
import { cleanGoogleProfile } from './auth.validators.js';
import { AuthEvent, recordAuthEvent } from './authEvent.model.js';
import { sendWelcomeEmail } from './signup.service.js';

// "Continue with Google": the browser goes to Google, picks an account and comes back with a
// one-time code. The server swaps that code for the person's name and email. No script of Google
// runs on our pages, and no password or Google key ever reaches the browser.

export const TRIP_MINUTES = 10;
const GOOGLE_PAGE = 'https://accounts.google.com/o/oauth2/v2/auth';
const GOOGLE_TOKENS = 'https://oauth2.googleapis.com/token';
const ISSUERS = ['https://accounts.google.com', 'accounts.google.com'];
const WAIT_MS = 10_000;

/** From this day on, every new account typed a code from its email (see signup.service.js). */
const CODES_SINCE = new Date('2026-12-25T00:00:00Z');

/** Why it didn't work. `reason` is what the login page gets: see client lib/google.js. */
export class GoogleProblem extends Error {
  constructor(reason, message = reason) {
    super(message);
    this.reason = reason;
  }
}

export const isReady = () => Boolean(env.google.clientId && env.google.clientSecret);
const callbackUrl = () => `${env.clientUrl}/api/v1/auth/google/callback`;

/** Only addresses inside Splitzy, so a link can't use our login to send people somewhere else. */
function insidePath(value) {
  if (typeof value !== 'string' || !value.startsWith('/') || value.length > 500) return undefined;
  try {
    const { origin, pathname, search } = new URL(value, env.clientUrl);
    const inside = origin === new URL(env.clientUrl).origin && !pathname.startsWith('//');
    return inside ? pathname + search : undefined;
  } catch {
    return undefined;
  }
}

/** What to remember while someone is at Google: the form they came from and where they go next. */
export const tripFrom = ({ from, redirect }) => ({
  from: from === 'signup' ? 'signup' : 'login',
  redirect: insidePath(redirect),
});

/** Google's address to go to, and the token for the cookie that recognises them on the way back. */
export function startTrip(trip) {
  const state = randomToken(); // comes back in the address: proves this browser asked
  const nonce = randomToken(); // comes back inside Google's answer: proves it is for this login
  const verifier = randomToken(); // PKCE: a stolen code is worth nothing without it
  const token = jwt.sign({ ...trip, state, nonce, verifier }, env.jwtAccessSecret, {
    audience: 'google-login',
    expiresIn: `${TRIP_MINUTES}m`,
  });
  const query = new URLSearchParams({
    client_id: env.google.clientId,
    redirect_uri: callbackUrl(),
    response_type: 'code',
    scope: 'openid email profile',
    state,
    nonce,
    code_challenge: crypto.createHash('sha256').update(verifier).digest('base64url'),
    code_challenge_method: 'S256',
    prompt: 'select_account', // people share phones: always ask which account
  });
  return { url: `${GOOGLE_PAGE}?${query}`, token };
}

/** Null when the cookie is missing, too old or not ours. */
export function readTrip(token) {
  try {
    return jwt.verify(token, env.jwtAccessSecret, { audience: 'google-login' });
  } catch {
    return null;
  }
}

/** Back from Google. Logs this device in, and makes the account the first time. */
export async function finishTrip(trip, { code, state, error }, meta = {}) {
  if (!trip || state !== trip.state) throw new GoogleProblem('expired');
  if (error === 'access_denied') throw new GoogleProblem('cancelled');
  if (error || typeof code !== 'string') throw new GoogleProblem('failed', `Google: ${error}`);

  const person = await askGoogle(code, trip);
  const { user, isNew } = await findOrMake(person, meta);
  const tokens = await createSession(user._id, meta.userAgent);
  await recordAuthEvent(isNew ? 'signup' : 'login', { user: user._id, email: user.email }, meta);
  if (isNew) sendWelcomeEmail(user); // not awaited: nobody waits for it
  return { user, tokens, isNew };
}

/** Swaps the one-time code for who this is. */
async function askGoogle(code, { nonce, verifier }) {
  const res = await fetch(GOOGLE_TOKENS, {
    method: 'POST',
    body: new URLSearchParams({
      code,
      client_id: env.google.clientId,
      client_secret: env.google.clientSecret,
      redirect_uri: callbackUrl(),
      grant_type: 'authorization_code',
      code_verifier: verifier,
    }),
    signal: AbortSignal.timeout(WAIT_MS),
  });
  const answer = await res.json().catch(() => ({}));
  if (!res.ok) throw new GoogleProblem('failed', `Google: ${res.status} ${answer.error}`);

  // This comes straight from Google over https, so its signature needs no check of its own
  // (OpenID Connect Core 3.1.3.7). Who it is for, and for which login, does.
  const who = jwt.decode(answer.id_token) ?? {};
  const isOurs =
    ISSUERS.includes(who.iss) &&
    who.aud === env.google.clientId &&
    who.nonce === nonce &&
    who.exp * 1000 > Date.now();
  if (!isOurs || typeof who.sub !== 'string' || !who.sub) {
    throw new GoogleProblem('failed', 'Google: the answer is not for this login');
  }
  return who;
}

async function findOrMake(who, meta) {
  const known = await User.findOne({ googleId: who.sub });
  if (known) return { user: await enter(known) };

  const profile = who.email_verified === true && (await cleanGoogleProfile(who));
  if (!profile) throw new GoogleProblem('email');
  const sameEmail = await User.findOne({ email: profile.email });
  if (sameEmail) return { user: await link(sameEmail, who, meta) };

  const now = new Date();
  try {
    const user = await User.create({
      ...profile,
      googleId: who.sub,
      hasPassword: false,
      lastLoginAt: now,
      lastActiveAt: now,
    });
    return { user, isNew: true };
  } catch (err) {
    if (err.code !== 11000) throw err;
    // Tapped twice, and the other one was first.
    const mine = await User.findOne({ googleId: who.sub });
    if (!mine) throw new GoogleProblem('password');
    return { user: await enter(mine) };
  }
}

async function enter(user) {
  if (user.isDeleted) throw new GoogleProblem('failed', 'This account was deleted');
  const now = new Date();
  await User.updateOne({ _id: user._id }, { lastLoginAt: now, lastActiveAt: now });
  return user;
}

/** First time with Google for someone who already has an account with this email: the same one. */
async function link(user, who, meta) {
  if (user.isDeleted) throw new GoogleProblem('failed', 'This account was deleted');
  // Google only knows for sure who owns an address when it runs that mailbox itself.
  const runsMailbox = /@gmail\.com$/.test(user.email) || Boolean(who.hd);
  if (!runsMailbox || user.googleId) throw new GoogleProblem('password');

  // Accounts from before the emailed codes may have been made by a stranger with this address.
  // Google shows who the owner is, so an old password that was never proven stops working.
  const proven =
    user.createdAt >= CODES_SINCE ||
    (await AuthEvent.exists({ user: user._id, type: 'password_reset' }));
  const linked = await User.findOneAndUpdate(
    { _id: user._id, googleId: { $exists: false }, isDeleted: false },
    {
      googleId: who.sub,
      ...(!proven && { hasPassword: false, $unset: { passwordHash: 1 } }),
    },
    { returnDocument: 'after' },
  );
  if (!linked) {
    const mine = await User.findOne({ googleId: who.sub }); // tapped twice
    if (!mine) throw new GoogleProblem('password');
    return enter(mine);
  }
  if (!proven) await endAllSessions(user._id);
  await recordAuthEvent('google_linked', { user: user._id, email: user.email }, meta);
  return enter(linked);
}
