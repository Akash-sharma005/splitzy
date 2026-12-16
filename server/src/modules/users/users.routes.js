import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import * as c from './users.controller.js';
import { changePasswordRules, updateProfileRules } from './users.validators.js';

const router = Router();

router.patch('/users/me', requireAuth, validate(updateProfileRules), c.updateMe);
router.patch('/users/me/password', requireAuth, validate(changePasswordRules), c.changePassword);
router.get('/users/me/summary', requireAuth, c.summary);
router.get('/users/me/friends', requireAuth, c.friends);

export default router;
