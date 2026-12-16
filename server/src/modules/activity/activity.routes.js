import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.js';
import { idParam, paginationQuery, validate } from '../../middleware/validate.js';
import * as c from './activity.controller.js';

const router = Router();

router.get('/groups/:groupId/activity', validate(paginationQuery), c.groupTimeline);
router.get(
  '/groups/:groupId/expenses/:expenseId/history',
  validate([idParam('expenseId')]),
  c.expenseHistory,
);
router.get('/activity', requireAuth, validate(paginationQuery), c.mine);

export default router;
