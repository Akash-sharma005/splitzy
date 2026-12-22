import mongoose from 'mongoose';
import { SETTLEMENT_METHODS, SETTLEMENT_STATUSES } from '@splitzy/shared';

const { ObjectId } = mongoose.Schema.Types;

const settlementSchema = new mongoose.Schema(
  {
    group: { type: ObjectId, ref: 'Group', required: true },
    from: { type: ObjectId, ref: 'User', required: true }, // payer
    to: { type: ObjectId, ref: 'User', required: true }, // receiver
    amountPaise: {
      type: Number,
      required: true,
      min: 1,
      validate: { validator: Number.isSafeInteger, message: 'Must be integer paise' },
    },
    status: {
      type: String,
      enum: Object.values(SETTLEMENT_STATUSES),
      default: SETTLEMENT_STATUSES.PENDING,
    },
    method: { type: String, enum: SETTLEMENT_METHODS, default: 'upi' },
    note: { type: String, maxlength: 200 },
    confirmedAt: Date,
    rejectedAt: Date,
  },
  { timestamps: true },
);

// Only CONFIRMED settlements count in balances.
settlementSchema.index({ group: 1, status: 1 });
settlementSchema.index({ to: 1, status: 1 });
// One payment at a time waits for an answer between two people in a group.
settlementSchema.index(
  { group: 1, from: 1, to: 1 },
  { unique: true, partialFilterExpression: { status: SETTLEMENT_STATUSES.PENDING } },
);

export const Settlement = mongoose.model('Settlement', settlementSchema);
