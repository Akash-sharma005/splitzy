import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.js';
import {
  accountLoginLimiter,
  accountResetLimiter,
  loginLimiter,
  resetLimiter,
  signupLimiter,
} from '../../middleware/rateLimit.js';
import { validate } from '../../middleware/validate.js';
import * as c from './auth.controller.js';
import {
  forgotPasswordRules,
  loginRules,
  resetPasswordRules,
  signupRules,
} from './auth.validators.js';

const router = Router();

router.post('/auth/signup', signupLimiter, validate(signupRules), c.signup);
router.post('/auth/login', loginLimiter, validate(loginRules), accountLoginLimiter, c.login);
router.post('/auth/refresh', c.refresh);
router.post('/auth/logout', c.logout);
router.post('/auth/logout-all', requireAuth, c.logoutAll);
router.post(
  '/auth/forgot-password',
  resetLimiter,
  validate(forgotPasswordRules),
  accountResetLimiter,
  c.forgotPassword,
);
router.post('/auth/reset-password', resetLimiter, validate(resetPasswordRules), c.resetPassword);
router.get('/auth/sessions', requireAuth, c.sessions);
router.get('/auth/me', requireAuth, c.me);

export default router;
