import { body, query } from 'express-validator';
import { SETTLEMENT_METHODS, SETTLEMENT_STATUSES } from '@splitzy/shared';
import { idParam, isId, newIdRule, paginationQuery, single } from '../../middleware/validate.js';

export const payInfoRules = [isId(query('to'), 'Who are you paying?')];
export const createSettlementRules = [
  newIdRule(),
  isId(body('to'), 'Who are you paying?'),
  single(body('amountPaise')).isInt({ min: 1 }).toInt(),
  single(body('method').optional()).isIn(SETTLEMENT_METHODS),
  body('note').optional().isString().trim().isLength({ max: 200 }),
];
export const listSettlementRules = [
  ...paginationQuery,
  single(query('status').optional()).isIn(Object.values(SETTLEMENT_STATUSES)),
];
export const settlementIdRules = [idParam('id')];
