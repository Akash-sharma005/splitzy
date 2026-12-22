import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.js';
import { requireGroupAdmin } from '../../middleware/groupMember.js';
import { inviteLimiter } from '../../middleware/rateLimit.js';
import { validate } from '../../middleware/validate.js';
import * as c from './groups.controller.js';
import * as v from './groups.validators.js';

// NOTE: requireAuth + requireGroupMember already ran for every /groups/:groupId/* path
// (see routes/index.js). Here we only add admin checks.
const router = Router();

router.post('/groups', requireAuth, validate(v.createGroupRules), c.create);
router.get('/groups', requireAuth, c.list);
router.get('/groups/:groupId', c.get);
router.patch('/groups/:groupId', requireGroupAdmin, validate(v.updateGroupRules), c.update);
router.post('/groups/:groupId/archive', requireGroupAdmin, c.archive);
router.post('/groups/:groupId/unarchive', requireGroupAdmin, c.unarchive);
router.delete('/groups/:groupId', requireGroupAdmin, c.remove);

router.get('/groups/:groupId/invite-link', c.getInvite); // any member can share it
router.post('/groups/:groupId/invite-link', requireGroupAdmin, c.resetInvite);
router.delete('/groups/:groupId/invite-link', requireGroupAdmin, c.disableInvite);
router.get('/invites/:token', inviteLimiter, validate(v.inviteTokenRules), c.previewInvite); // Public
router.post(
  '/invites/:token/join',
  inviteLimiter,
  requireAuth,
  validate(v.inviteTokenRules),
  c.joinInvite,
);

router.patch(
  '/groups/:groupId/members/:userId',
  requireGroupAdmin,
  validate(v.memberRoleRules),
  c.setRole,
);
router.delete(
  '/groups/:groupId/members/:userId',
  requireGroupAdmin,
  validate(v.memberParamRules),
  c.removeMember,
);
router.post('/groups/:groupId/leave', c.leave);

router.post('/direct/:friendId', requireAuth, validate(v.directRules), c.direct);

export default router;
