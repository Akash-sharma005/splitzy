import mongoose from 'mongoose';
import { BASE_CURRENCY, CATEGORIES, CURRENCIES, SPLIT_TYPES } from '@splitzy/shared';

const { ObjectId } = mongoose.Schema.Types;
const paise = {
  type: Number,
  required: true,
  validate: { validator: Number.isSafeInteger, message: 'Must be integer paise' },
};

// Each split stores the FINAL paise amount (even for percent/shares) so balance maths reads one field.
const splitSchema = new mongoose.Schema(
  {
    user: { type: ObjectId, ref: 'User', required: true },
    amountPaise: paise,
    percent: Number,
    shares: Number,
  },
  { _id: false },
);

const expenseSchema = new mongoose.Schema(
  {
    group: { type: ObjectId, ref: 'Group', required: true },
    description: { type: String, required: true, trim: true, maxlength: 140 },
    category: { type: String, enum: CATEGORIES, default: 'other' },
    date: { type: Date, default: Date.now },
    paidBy: { type: ObjectId, ref: 'User', required: true },

    amountPaise: paise, // always INR; used for all balance maths
    originalAmount: Number, // only for non-INR expenses
    currency: { type: String, enum: CURRENCIES, default: BASE_CURRENCY },
    exchangeRate: Number,

    splitType: { type: String, enum: Object.values(SPLIT_TYPES), required: true },
    splits: { type: [splitSchema], required: true },

    billImageUrl: String,
    billImagePublicId: { type: String, select: false },
    notes: { type: String, maxlength: 500 },

    createdBy: { type: ObjectId, ref: 'User', required: true },
    updatedBy: { type: ObjectId, ref: 'User' },
    version: { type: Number, default: 1 }, // optimistic concurrency: PATCH must send current version

    isDeleted: { type: Boolean, default: false },
    deletedAt: Date,
    deletedBy: { type: ObjectId, ref: 'User' },
  },
  { timestamps: true },
);

// Rule from the architecture doc: sum(splits.amountPaise) === amountPaise.
// The service checks this first; this is the safety net.
expenseSchema.pre('validate', function checkSplitsSum(next) {
  const total = (this.splits || []).reduce((sum, s) => sum + s.amountPaise, 0);
  if (total !== this.amountPaise) {
    this.invalidate('splits', `Splits add up to ${total}, expected ${this.amountPaise}`);
  }
  next();
});

expenseSchema.index({ group: 1, isDeleted: 1, date: -1 });

export const Expense = mongoose.model('Expense', expenseSchema);
