import { Router } from 'express';
import { idParam, validate } from '../../middleware/validate.js';
import * as c from './reminders.controller.js';

const router = Router();
const path = '/groups/:groupId/reminders/:userId'; // userId is the friend who owes me

router.get(path, validate([idParam('userId')]), c.show);
router.post(path, validate([idParam('userId')]), c.send);

export default router;
