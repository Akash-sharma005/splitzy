import mongoose from 'mongoose';
import { BASE_CURRENCY } from '@splitzy/shared';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    // Empty for someone who only logs in with Google.
    passwordHash: {
      type: String,
      select: false,
      required() {
        return this.hasPassword;
      },
    },
    hasPassword: { type: Boolean, default: true },
    googleId: { type: String, unique: true, sparse: true }, // Google's own number for this person
    upiId: { type: String, trim: true },
    avatarUrl: String,
    defaultCurrency: { type: String, default: BASE_CURRENCY },
    emailReminders: { type: Boolean, default: true },
    isDeleted: { type: Boolean, default: false },
    // Activity: set on login/signup, and on token refresh (about every 15 min while the app is open).
    lastLoginAt: Date,
    lastActiveAt: Date,
    // Forgot password: SHA-256 of the emailed token, single use, 30 minutes.
    resetTokenHash: { type: String, select: false, index: { sparse: true } },
    resetExpiresAt: { type: Date, select: false },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_doc, ret) => {
        ret.id = ret._id;
        delete ret._id;
        delete ret.__v;
        delete ret.passwordHash;
        delete ret.googleId;
        delete ret.resetTokenHash;
        delete ret.resetExpiresAt;
        return ret;
      },
    },
  },
);

export const User = mongoose.model('User', userSchema);
