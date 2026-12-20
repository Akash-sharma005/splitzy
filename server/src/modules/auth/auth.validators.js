import { body } from 'express-validator';

// Factories, not shared chains: express-validator chains are mutable, so reusing one
// would leak signup's rules (e.g. min length) into login.
const email = () => body('email').isEmail().withMessage('Enter a valid email').normalizeEmail();
const password = () => body('password').isString().withMessage('Password is required');
const newPassword = (field) =>
  body(field)
    .isString()
    .withMessage('Password is required')
    .isLength({ min: 8, max: 128 })
    .withMessage('Password must be 8–128 characters');

export const signupRules = [
  body('name').isString().trim().isLength({ min: 1, max: 80 }).withMessage('Name is required'),
  email(),
  newPassword('password'),
  body('upiId')
    .optional({ values: 'falsy' })
    .trim()
    .matches(/^[\w.-]{2,256}@[a-zA-Z][a-zA-Z]{2,64}$/)
    .withMessage('Enter a valid UPI ID, e.g. name@okaxis'),
];

export const loginRules = [email(), password().notEmpty()];

export const forgotPasswordRules = [email()];

export const resetPasswordRules = [
  body('token').isString().isLength({ min: 20, max: 200 }).withMessage('Reset link is invalid'),
  newPassword('newPassword'),
];
