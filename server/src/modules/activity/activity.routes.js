import { Router } from 'express';
import { query } from 'express-validator';
import { requireAuth } from '../../middleware/auth.js';
import { idParam, paginationQuery, single, validate } from '../../middleware/validate.js';
import * as c from './activity.controller.js';
import { KINDS } from './activity.service.js';

const router = Router();

router.get('/groups/:groupId/activity', validate(paginationQuery), c.groupTimeline);
router.get(
  '/groups/:groupId/expenses/:expenseId/history',
  validate([idParam('expenseId')]),
  c.expenseHistory,
);
router.get(
  '/activity',
  requireAuth,
  validate([...paginationQuery, single(query('kind').optional()).isIn(Object.keys(KINDS))]),
  c.mine,
);

export default router;
