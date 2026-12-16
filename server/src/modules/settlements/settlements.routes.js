import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import * as c from './settlements.controller.js';
import * as v from './settlements.validators.js';

const router = Router();
const base = '/groups/:groupId/settlements';

router.get(`${base}/pay-info`, validate(v.payInfoRules), c.payInfo);
router.post(base, validate(v.createSettlementRules), c.create);
router.get(base, validate(v.listSettlementRules), c.list);
router.post(`${base}/:id/confirm`, validate(v.settlementIdRules), c.confirm);
router.post(`${base}/:id/reject`, validate(v.settlementIdRules), c.reject);
router.delete(`${base}/:id`, validate(v.settlementIdRules), c.cancel);
router.get('/settlements/pending', requireAuth, c.pending);

export default router;
