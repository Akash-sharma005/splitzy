import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.js';
import { idParam, paginationQuery, validate } from '../../middleware/validate.js';
import * as c from './notifications.controller.js';

const router = Router();

router.get('/notifications', requireAuth, validate(paginationQuery), c.list);
router.patch('/notifications/read-all', requireAuth, c.readAll);
router.patch('/notifications/:id/read', requireAuth, validate([idParam('id')]), c.read);

export default router;
