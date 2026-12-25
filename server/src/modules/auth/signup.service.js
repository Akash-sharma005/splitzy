import { env } from '../../config/env.js';
import { mailMode, sendMail } from '../../config/mailer.js';
import { ApiError } from '../../lib/ApiError.js';
import { signupCodeEmail } from '../../lib/emails/signupCodeEmail.js';
import { welcomeEmail } from '../../lib/emails/welcomeEmail.js';
import { logger } from '../../lib/logger.js';
import { hashPassword } from '../../lib/passwords.js';
import { hashToken, randomToken } from '../../lib/tokens.js';
import { User } from '../users/user.model.js';
import { createSession } from './auth.service.js';
import { recordAuthEvent } from './authEvent.model.js';
import {
  CODE_MINUTES,
  CODE_TRIES,
  PendingSignup,
  SIGNUP_HOURS,
  codeFor,
} from './pendingSignup.model.js';

// Signing up takes two steps: fill in the form, then type the code from the email.
// It is a code and not a link on purpose. With a link, the owner of an email could tap
// "confirm" on an account a stranger made, with a password only the stranger knows.

const MINUTE = 60 * 1000;
const codeExpiry = () => new Date(Date.now() + CODE_MINUTES * MINUTE);
const emailTaken = () =>
  ApiError.conflict('An account with this email already exists', 'EMAIL_TAKEN');

/** Step 1. Makes no account yet. Returns the token for the signup cookie. */
export async function startSignup({ name, email, password, upiId }) {
  if (await User.exists({ email })) throw emailTaken();
  const token = randomToken();
  const pending = await PendingSignup.create({
    tokenHash: hashToken(token),
    name,
    email,
    passwordHash: await hashPassword(password),
    upiId: upiId || undefined,
    codeExpiresAt: codeExpiry(),
    expiresAt: new Date(Date.now() + SIGNUP_HOURS * 60 * MINUTE),
  });
  return { token, email, emailSent: await emailCode(pending) };
}

/** Waits for the answer of the email service, so the page can say when it didn't work. */
async function emailCode(pending) {
  const code = codeFor(pending);
  // No email service in development: print the code so it can be typed by hand.
  if (mailMode === 'log' && !env.isProd && !env.isTest) {
    logger.info({ email: pending.email, code }, 'Signup code (dev only, email not sent)');
  }
  try {
    await sendMail({ to: pending.email, ...signupCodeEmail({ code, minutes: CODE_MINUTES }) });
    return true;
  } catch (err) {
    logger.error(
      { err: err.message, email: pending.email, mailMode },
      'Could not send signup code',
    );
    return false;
  }
}

/** The same code again, so an email that comes late still works. A new one if it was used up. */
export async function resendCode(pending) {
  const usedUp = pending.tries >= CODE_TRIES || pending.codeExpiresAt <= new Date();
  const fresh = await PendingSignup.findOneAndUpdate(
    { _id: pending._id, codeRound: pending.codeRound },
    {
      codeExpiresAt: codeExpiry(),
      ...(usedUp && { tries: 0, codeRound: pending.codeRound + 1 }),
    },
    { returnDocument: 'after' },
  );
  // Nothing found: tapped twice, and the other tap already made the new code.
  const current = fresh ?? (await PendingSignup.findById(pending._id));
  return { emailSent: await emailCode(current) };
}

/** Step 2. The right code makes the account and logs this device in. */
export async function finishSignup({ _id }, code, meta = {}) {
  // Counted before looking, so many guesses at the same moment don't get extra tries.
  const pending = await PendingSignup.findOneAndUpdate(
    { _id, tries: { $lt: CODE_TRIES }, codeExpiresAt: { $gt: new Date() } },
    { $inc: { tries: 1 } },
    { returnDocument: 'after' },
  );
  if (!pending) {
    throw ApiError.badRequest(
      'This code doesn’t work any more. Send a new one.',
      undefined,
      'CODE_EXPIRED',
    );
  }
  if (code !== codeFor(pending)) {
    const left = CODE_TRIES - pending.tries;
    throw ApiError.badRequest(
      left
        ? `That code isn’t right. ${left} ${left === 1 ? 'try' : 'tries'} left.`
        : 'That code isn’t right. Send a new one to try again.',
      undefined,
      'CODE_WRONG',
    );
  }

  const { user, isNew } = await makeAccount(pending);
  const tokens = await createSession(user._id, meta.userAgent);
  if (isNew) {
    await recordAuthEvent('signup', { user: user._id, email: user.email }, meta);
    sendWelcomeEmail(user); // not awaited: nobody waits for it
  }
  return { user, tokens };
}

async function makeAccount(pending) {
  const { _id, name, email, passwordHash, upiId } = pending;
  const now = new Date();
  try {
    // The account gets the id of the signup, so the same signup can only make one.
    const user = await User.create({
      _id,
      name,
      email,
      passwordHash,
      upiId,
      lastLoginAt: now,
      lastActiveAt: now,
    });
    // Kept for a moment: if our answer got lost on the way, the same code works once more.
    await PendingSignup.updateOne({ _id }, { expiresAt: new Date(Date.now() + 10 * MINUTE) });
    return { user, isNew: true };
  } catch (err) {
    if (err.code !== 11000) throw err;
    const mine = await User.findOne({ _id, isDeleted: false });
    if (mine) return { user: mine, isNew: false };
    throw emailTaken(); // someone else confirmed this email first
  }
}

/** Fire-and-forget welcome email. Errors are only logged. */
export function sendWelcomeEmail(user) {
  const email = welcomeEmail({ name: user.name, appUrl: env.clientUrl });
  sendMail({ to: user.email, ...email }).catch((err) => {
    logger.error({ err: err.message, email: user.email, mailMode }, 'Could not send welcome email');
  });
}
