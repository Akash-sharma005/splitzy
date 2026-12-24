import { body, param } from 'express-validator';
import { GROUP_TYPES, MEMBER_ROLES } from '@splitzy/shared';
import { idParam } from '../../middleware/validate.js';

// Direct (two-person) groups are made by the app, never picked.
const PICKABLE_TYPES = Object.values(GROUP_TYPES).filter((t) => t !== GROUP_TYPES.DIRECT);

const budget = body('budgetPaise')
  .optional({ values: 'null' })
  .isInt({ min: 1, max: Number.MAX_SAFE_INTEGER })
  .withMessage('Enter a valid budget')
  .toInt();

export const createGroupRules = [
  body('name')
    .isString()
    .trim()
    .isLength({ min: 1, max: 80 })
    .withMessage('Group name is required'),
  body('type').optional().isIn(PICKABLE_TYPES),
  budget,
];

export const updateGroupRules = [
  body('name')
    .optional()
    .isString()
    .trim()
    .isLength({ min: 1, max: 80 })
    .withMessage('Group name is required'),
  budget,
];

export const memberRoleRules = [idParam('userId'), body('role').isIn(Object.values(MEMBER_ROLES))];
export const memberParamRules = [idParam('userId')];
export const inviteTokenRules = [param('token').isString().isLength({ min: 20, max: 100 })];
export const directRules = [idParam('friendId')];
