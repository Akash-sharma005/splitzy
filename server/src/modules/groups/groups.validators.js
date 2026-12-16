import { body, param } from 'express-validator';
import { GROUP_TYPES, MEMBER_ROLES } from '@splitzy/shared';
import { idParam } from '../../middleware/validate.js';

const budget = body('budgetPaise').optional({ values: 'null' }).isInt({ min: 1 }).toInt();

export const createGroupRules = [
  body('name')
    .isString()
    .trim()
    .isLength({ min: 1, max: 80 })
    .withMessage('Group name is required'),
  body('type').optional().isIn([GROUP_TYPES.NORMAL, GROUP_TYPES.TRIP]),
  budget,
];

export const updateGroupRules = [
  body('name').optional().isString().trim().isLength({ min: 1, max: 80 }),
  budget,
];

export const memberRoleRules = [idParam('userId'), body('role').isIn(Object.values(MEMBER_ROLES))];
export const memberParamRules = [idParam('userId')];
export const inviteTokenRules = [param('token').isString().isLength({ min: 20, max: 100 })];
export const directRules = [idParam('friendId')];
