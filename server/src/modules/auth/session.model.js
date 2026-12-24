import mongoose from 'mongoose';
import { verifyAccessToken } from '../../lib/tokens.js';

// One document per logged-in device. Deleting it logs that device out.
const sessionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    refreshTokenHash: { type: String, required: true },
    userAgent: String,
    expiresAt: { type: Date, required: true },
  },
  { timestamps: true },
);

sessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const Session = mongoose.model('Session', sessionSchema);

/**
 * Who an access token belongs to, or null when it is wrong, too old, or its device was logged
 * out. Used by the API and by the live connection.
 */
export async function readAccessToken(token) {
  let payload;
  try {
    payload = verifyAccessToken(token);
  } catch {
    return null;
  }
  const { sub: userId, sid: sessionId } = payload;
  if (!sessionId || !(await Session.exists({ _id: sessionId, user: userId }))) return null;
  return { userId, sessionId };
}
