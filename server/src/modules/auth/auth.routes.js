import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.js';
import { authLimiter } from '../../middleware/rateLimit.js';
import { validate } from '../../middleware/validate.js';
import * as c from './auth.controller.js';
import { loginRules, signupRules } from './auth.validators.js';

const router = Router();

router.post('/auth/signup', authLimiter, validate(signupRules), c.signup);
router.post('/auth/login', authLimiter, validate(loginRules), c.login);
router.post('/auth/refresh', c.refresh);
router.post('/auth/logout', c.logout);
router.post('/auth/logout-all', requireAuth, c.logoutAll);
router.get('/auth/me', requireAuth, c.me);

export default router;
