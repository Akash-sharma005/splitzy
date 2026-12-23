import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.js';
import { authLimiter, resetLimiter } from '../../middleware/rateLimit.js';
import { validate } from '../../middleware/validate.js';
import * as c from './auth.controller.js';
import {
  forgotPasswordRules,
  loginRules,
  resetPasswordRules,
  signupRules,
} from './auth.validators.js';

const router = Router();

router.post('/auth/signup', authLimiter, validate(signupRules), c.signup);
router.post('/auth/login', authLimiter, validate(loginRules), c.login);
router.post('/auth/refresh', c.refresh);
router.post('/auth/logout', c.logout);
router.post('/auth/logout-all', requireAuth, c.logoutAll);
router.post('/auth/forgot-password', resetLimiter, validate(forgotPasswordRules), c.forgotPassword);
router.post('/auth/reset-password', resetLimiter, validate(resetPasswordRules), c.resetPassword);
router.get('/auth/sessions', requireAuth, c.sessions);
router.get('/auth/me', requireAuth, c.me);

export default router;
