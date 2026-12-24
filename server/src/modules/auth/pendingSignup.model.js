import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { env } from '../../config/env.js';
import { hashToken, randomToken } from '../../lib/tokens.js';

export const CODE_MINUTES = 30;
export const CODE_TRIES = 5;
export const SIGNUP_HOURS = 24;

// Someone who filled in the signup form but hasn't typed the emailed code yet. The account is
// only made when the code is right, so an email that isn't yours never gets an account, and
// never keeps its real owner from signing up. Many can wait for the same email.
const pendingSignupSchema = new mongoose.Schema(
  {
    tokenHash: { type: String, required: true, unique: true }, // SHA-256 of the signup cookie
    email: { type: String, required: true, lowercase: true, trim: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    passwordHash: { type: String, required: true },
    upiId: { type: String, trim: true },
    codeRound: { type: Number, default: 1 }, // each round has its own code
    tries: { type: Number, default: 0 },
    codeExpiresAt: { type: Date, required: true },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: true },
);

pendingSignupSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const PendingSignup = mongoose.model('PendingSignup', pendingSignupSchema, 'pendingSignups');

/**
 * The 6 numbers for this signup. Worked out with our secret instead of saved, so the database
 * doesn't give it away, and "Send again" can send the same code: a late email still works.
 */
export function codeFor({ _id, codeRound }) {
  const mac = crypto
    .createHmac('sha256', env.jwtAccessSecret)
    .update(`signup-code:${_id}:${codeRound}`)
    .digest();
  return String(mac.readUIntBE(0, 6) % 1_000_000).padStart(6, '0');
}

export const findPending = (token) =>
  token
    ? PendingSignup.findOne({
        tokenHash: hashToken(String(token)),
        expiresAt: { $gt: new Date() },
      })
    : null;

export const latestPending = (email) =>
  PendingSignup.findOne({ email, expiresAt: { $gt: new Date() } }).sort({ createdAt: -1 });

/** Lets this browser carry on with a signup. Returns the token for its cookie. */
export async function openAgain(pending) {
  const token = randomToken();
  await PendingSignup.updateOne({ _id: pending._id }, { tokenHash: hashToken(token) });
  return token;
}
