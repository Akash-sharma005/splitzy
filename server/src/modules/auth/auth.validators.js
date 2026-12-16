import { body } from 'express-validator';

// Factories, not shared chains: express-validator chains are mutable, so reusing one
// would leak signup's rules (e.g. min length) into login.
const email = () => body('email').isEmail().withMessage('Enter a valid email').normalizeEmail();
const password = () => body('password').isString().withMessage('Password is required');

export const signupRules = [
  body('name').isString().trim().isLength({ min: 1, max: 80 }).withMessage('Name is required'),
  email(),
  password().isLength({ min: 8, max: 128 }).withMessage('Password must be 8–128 characters'),
];

export const loginRules = [email(), password().notEmpty()];
