import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.js';
import { uploadBillImage } from '../../middleware/upload.js';
import { paginationQuery, validate } from '../../middleware/validate.js';
import * as c from './expenses.controller.js';
import * as v from './expenses.validators.js';

// Membership already checked in routes/index.js. Creator-or-admin is checked in the service.
const router = Router();
const base = '/groups/:groupId/expenses';

router.get('/expenses', requireAuth, validate(paginationQuery), c.mine); // from all my groups
router.post(base, validate(v.createExpenseRules), c.create);
router.get(base, validate(v.listExpenseRules), c.list);
router.get(`${base}/:expenseId`, validate(v.expenseIdRules), c.get);
router.patch(`${base}/:expenseId`, validate(v.updateExpenseRules), c.update);
router.delete(`${base}/:expenseId`, validate(v.expenseIdRules), c.remove);
router.post(`${base}/:expenseId/restore`, validate(v.expenseIdRules), c.restore);
router.post(`${base}/:expenseId/bill`, validate(v.expenseIdRules), uploadBillImage, c.uploadBill);
router.delete(`${base}/:expenseId/bill`, validate(v.expenseIdRules), c.removeBill);

export default router;
