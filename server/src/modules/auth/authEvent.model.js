import mongoose from 'mongoose';

export const AUTH_EVENTS = [
  'signup',
  'login',
  'login_failed',
  'logout',
  'logout_all',
  'password_reset_requested',
  'password_reset',
  'password_changed',
  'google_linked',
];

// Append-only record of account activity: who signed up, logged in, reset a password, and when.
// Kept apart from activityLogs, which is the per-group history of expenses and settlements.
const authEventSchema = new mongoose.Schema(
  {
    // Empty for a failed login with an email that has no account.
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
    email: { type: String, lowercase: true, trim: true },
    type: { type: String, enum: AUTH_EVENTS, required: true },
    ip: String,
    userAgent: String,
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

authEventSchema.index({ createdAt: -1 });

const refuse = function () {
  throw new Error('Auth events are append-only');
};
authEventSchema.pre(
  ['updateOne', 'updateMany', 'findOneAndUpdate', 'deleteOne', 'deleteMany', 'findOneAndDelete'],
  refuse,
);

export const AuthEvent = mongoose.model('AuthEvent', authEventSchema, 'authEvents');

/**
 * Saves one event. Never throws: a failed log line must not break login or signup.
 * `meta` is { ip, userAgent } from the request.
 */
export async function recordAuthEvent(type, { user, email } = {}, meta = {}) {
  try {
    await AuthEvent.create({
      type,
      user: user || undefined,
      email,
      ip: meta.ip,
      userAgent: meta.userAgent?.slice(0, 200),
    });
  } catch {
    // Logging is best effort.
  }
}
