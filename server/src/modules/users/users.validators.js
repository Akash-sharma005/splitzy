import { body } from 'express-validator';
import { CURRENCIES } from '@splitzy/shared';
import { shortText, single } from '../../middleware/validate.js';

export const updateProfileRules = [
  shortText(body('name').optional(), 80, 'Name is required'),
  body('upiId')
    .optional({ values: 'null' })
    .isString()
    .matches(/^[\w.-]{2,256}@[a-zA-Z][a-zA-Z]{2,64}$/)
    .withMessage('Enter a valid UPI ID, e.g. name@okaxis'),
  single(body('defaultCurrency').optional()).isIn(CURRENCIES),
  single(body('emailReminders').optional()).isBoolean({ strict: true }),
];

export const changePasswordRules = [
  body('currentPassword').isString().notEmpty(),
  body('newPassword')
    .isString()
    .isLength({ min: 8, max: 128 })
    .withMessage('Password must be 8–128 characters'),
];
