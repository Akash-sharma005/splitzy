import { Router } from 'express';
import { query } from 'express-validator';
import { requireAuth } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import * as c from './insights.controller.js';

const router = Router();

router.get('/groups/:groupId/budget', c.budget);
router.get('/groups/:groupId/insights', c.group);
router.get(
  '/users/me/insights',
  requireAuth,
  validate([
    query('month')
      .matches(/^\d{4}-(0[1-9]|1[0-2])$/)
      .withMessage('Use YYYY-MM'),
  ]),
  c.mine,
);

export default router;
