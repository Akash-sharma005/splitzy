import { Router } from 'express';
import { query } from 'express-validator';
import { CURRENCIES } from '@splitzy/shared';
import { requireAuth } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import * as c from './currency.controller.js';

const router = Router();

router.get('/currency/supported', requireAuth, c.supported);
router.get(
  '/currency/rate',
  requireAuth,
  validate([query('from').isIn(CURRENCIES), query('to').isIn(CURRENCIES)]),
  c.rate,
);

export default router;
