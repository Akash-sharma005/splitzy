import { body, query } from 'express-validator';
import {
  CATEGORIES,
  CURRENCIES,
  MAX_EXPENSE_PAISE,
  MAX_SHARES,
  SPLIT_TYPES,
} from '@splitzy/shared';
import {
  idParam,
  isId,
  newIdRule,
  paginationQuery,
  shortText,
  single,
} from '../../middleware/validate.js';

// A day typed as the year 0002 or 9999 would make the group's Insights draw thousands of years.
const FIRST_DAY = Date.UTC(2000, 0, 1);
const LAST_DAY = () => Date.now() + 2 * 24 * 60 * 60 * 1000; // it can be tomorrow elsewhere
const isNearby = (text) => {
  const time = new Date(text).getTime();
  return time >= FIRST_DAY && time <= LAST_DAY();
};

const expenseFields = (optional) => {
  const o = (chain) => (optional ? chain.optional() : chain);
  return [
    shortText(o(body('description')), 140, 'Say what it was for'),
    single(o(body('amountPaise')))
      .isInt({ min: 1, max: MAX_EXPENSE_PAISE })
      .withMessage('Amount must be whole paise, more than zero and up to ₹10 crore')
      .toInt(),
    isId(o(body('paidBy'))),
    single(o(body('splitType'))).isIn(Object.values(SPLIT_TYPES)),
    o(body('splits')).isArray({ min: 1, max: 50 }),
    isId(body('splits.*.user')),
    single(body('splits.*.amountPaise').optional())
      .isInt({ min: 0, max: MAX_EXPENSE_PAISE })
      .toInt(),
    single(body('splits.*.percent').optional()).isFloat({ min: 0, max: 100 }).toFloat(),
    single(body('splits.*.shares').optional()).isInt({ min: 0, max: MAX_SHARES }).toInt(),
    single(body('category').optional()).isIn(CATEGORIES),
    single(body('date').optional())
      .isISO8601()
      .bail()
      .custom(isNearby)
      .withMessage('Pick a day from 2000 until today')
      .toDate(),
    single(body('currency').optional()).isIn(CURRENCIES),
    single(body('originalAmount').optional()).isFloat({ gt: 0 }).toFloat(),
    body('notes').optional().isString().isLength({ max: 500 }),
  ];
};

export const expenseIdRules = [idParam('expenseId')];
export const createExpenseRules = [newIdRule(), ...expenseFields(false)];
export const updateExpenseRules = [
  idParam('expenseId'),
  single(body('version')).isInt({ min: 1 }).withMessage('Send the current version').toInt(),
  ...expenseFields(true),
];
export const listExpenseRules = [
  ...paginationQuery,
  single(query('category').optional()).isIn(CATEGORIES),
  isId(query('paidBy').optional()),
  single(query('from').optional()).isISO8601().toDate(),
  single(query('to').optional()).isISO8601().toDate(),
];
