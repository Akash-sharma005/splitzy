import { Router } from 'express';
import { query } from 'express-validator';
import { CATEGORIES } from '@splitzy/shared';
import { requireAuth } from '../../middleware/auth.js';
import { single, validate } from '../../middleware/validate.js';
import * as c from './insights.controller.js';

const router = Router();
const month = query('month')
  .isString()
  .bail()
  .matches(/^20\d{2}-(0[1-9]|1[0-2])$/)
  .withMessage('Use YYYY-MM');

router.get('/groups/:groupId/budget', c.budget);
router.get('/groups/:groupId/insights', c.group);
router.get('/users/me/insights', requireAuth, validate([month]), c.mine);
router.get(
  '/users/me/insights/expenses',
  requireAuth,
  validate([month, single(query('category')).isIn(CATEGORIES).withMessage('Unknown category')]),
  c.mineByCategory,
);

export default router;
