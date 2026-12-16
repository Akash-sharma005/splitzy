import { body } from 'express-validator';
import { CURRENCIES } from '@splitzy/shared';

export const updateProfileRules = [
  body('name').optional().isString().trim().isLength({ min: 1, max: 80 }),
  body('upiId')
    .optional({ values: 'null' })
    .matches(/^[\w.-]{2,256}@[a-zA-Z][a-zA-Z]{2,64}$/)
    .withMessage('Enter a valid UPI ID, e.g. name@okaxis'),
  body('avatarUrl')
    .optional({ values: 'null' })
    .isURL({ protocols: ['https'] }),
  body('defaultCurrency').optional().isIn(CURRENCIES),
  body('emailReminders').optional().isBoolean().toBoolean(),
];

export const changePasswordRules = [
  body('currentPassword').isString().notEmpty(),
  body('newPassword')
    .isString()
    .isLength({ min: 8, max: 128 })
    .withMessage('Password must be 8–128 characters'),
];
