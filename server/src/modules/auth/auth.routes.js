import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.js';
import {
  accountLoginLimiter,
  accountResetLimiter,
  accountSignupLimiter,
  codeLimiter,
  googleLimiter,
  loginLimiter,
  resetLimiter,
  signupLimiter,
} from '../../middleware/rateLimit.js';
import { validate } from '../../middleware/validate.js';
import * as c from './auth.controller.js';
import * as google from './google.controller.js';
import {
  forgotPasswordRules,
  loginRules,
  resetPasswordRules,
  signupCodeRules,
  signupRules,
} from './auth.validators.js';

const router = Router();

router.post('/auth/signup', signupLimiter, validate(signupRules), accountSignupLimiter, c.signup);
router.get('/auth/signup', c.pendingSignup);
router.delete('/auth/signup', c.cancelSignup);
router.post(
  '/auth/signup/resend',
  signupLimiter,
  c.requireSignup,
  accountSignupLimiter,
  c.resendCode,
);
router.post(
  '/auth/signup/verify',
  codeLimiter,
  validate(signupCodeRules),
  c.requireSignup,
  c.verifySignup,
);
router.post('/auth/login', loginLimiter, validate(loginRules), accountLoginLimiter, c.login);
// Pages the browser opens, not calls from the app: both answer by sending it on.
router.get('/auth/google', google.start);
router.get('/auth/google/callback', googleLimiter, google.callback);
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
