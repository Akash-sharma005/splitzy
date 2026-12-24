import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.js';
import { passwordLimiter } from '../../middleware/rateLimit.js';
import { uploadProfilePhoto } from '../../middleware/upload.js';
import { validate } from '../../middleware/validate.js';
import * as c from './users.controller.js';
import { changePasswordRules, updateProfileRules } from './users.validators.js';

const router = Router();

router.patch('/users/me', requireAuth, validate(updateProfileRules), c.updateMe);
router.patch(
  '/users/me/password',
  requireAuth,
  passwordLimiter,
  validate(changePasswordRules),
  c.changePassword,
);
router.put('/users/me/photo', requireAuth, uploadProfilePhoto, c.savePhoto);
router.delete('/users/me/photo', requireAuth, c.removePhoto);
router.get('/photos/:key', c.photo);
router.get('/users/me/summary', requireAuth, c.summary);
router.get('/users/me/friends', requireAuth, c.friends);

export default router;
