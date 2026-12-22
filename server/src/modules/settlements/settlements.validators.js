import { body, query } from 'express-validator';
import { SETTLEMENT_METHODS, SETTLEMENT_STATUSES } from '@splitzy/shared';
import { idParam, paginationQuery } from '../../middleware/validate.js';

export const payInfoRules = [query('to').isMongoId().withMessage('Who are you paying?')];
export const createSettlementRules = [
  body('to').isMongoId().withMessage('Who are you paying?'),
  body('amountPaise').isInt({ min: 1 }).toInt(),
  body('method').optional().isIn(SETTLEMENT_METHODS),
  body('note').optional().isString().trim().isLength({ max: 200 }),
];
export const listSettlementRules = [
  ...paginationQuery,
  query('status').optional().isIn(Object.values(SETTLEMENT_STATUSES)),
];
export const settlementIdRules = [idParam('id')];
