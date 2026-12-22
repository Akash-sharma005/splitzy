import { body, query } from 'express-validator';
import {
  CATEGORIES,
  CURRENCIES,
  MAX_EXPENSE_PAISE,
  MAX_SHARES,
  SPLIT_TYPES,
} from '@splitzy/shared';
import { idParam, paginationQuery } from '../../middleware/validate.js';

const expenseFields = (optional) => {
  const o = (chain) => (optional ? chain.optional() : chain);
  return [
    o(body('description')).isString().trim().isLength({ min: 1, max: 140 }),
    o(body('amountPaise'))
      .isInt({ min: 1, max: MAX_EXPENSE_PAISE })
      .withMessage('Amount must be whole paise, more than zero and up to ₹10 crore')
      .toInt(),
    o(body('paidBy')).isMongoId(),
    o(body('splitType')).isIn(Object.values(SPLIT_TYPES)),
    o(body('splits')).isArray({ min: 1, max: 50 }),
    body('splits.*.user').isMongoId(),
    body('splits.*.amountPaise').optional().isInt({ min: 0, max: MAX_EXPENSE_PAISE }).toInt(),
    body('splits.*.percent').optional().isFloat({ min: 0, max: 100 }).toFloat(),
    body('splits.*.shares').optional().isInt({ min: 0, max: MAX_SHARES }).toInt(),
    body('category').optional().isIn(CATEGORIES),
    body('date').optional().isISO8601().toDate(),
    body('currency').optional().isIn(CURRENCIES),
    body('originalAmount').optional().isFloat({ gt: 0 }).toFloat(),
    body('notes').optional().isString().isLength({ max: 500 }),
  ];
};

export const expenseIdRules = [idParam('expenseId')];
export const createExpenseRules = expenseFields(false);
export const updateExpenseRules = [
  idParam('expenseId'),
  body('version').isInt({ min: 1 }).withMessage('Send the current version').toInt(),
  ...expenseFields(true),
];
export const listExpenseRules = [
  ...paginationQuery,
  query('category').optional().isIn(CATEGORIES),
  query('paidBy').optional().isMongoId(),
  query('from').optional().isISO8601().toDate(),
  query('to').optional().isISO8601().toDate(),
];
