import { body, validationResult } from 'express-validator';
import { shortText } from '../../middleware/validate.js';

// Factories, not shared chains: express-validator chains are mutable, so reusing one
// would leak signup's rules (e.g. min length) into login.
// No quotes or brackets: "a@x.com"@y.com is allowed by the rules of email, but mail programs
// disagree on who gets it. A dash at Yahoo stays: it can be someone else's address without it.
const email = () =>
  body('email')
    .isString()
    .withMessage('Enter a valid email')
    .bail()
    .isEmail()
    .withMessage('Enter a valid email')
    .bail()
    .matches(/^[^\s"(),:;<>[\]\\]+$/)
    .withMessage('Enter a valid email')
    .normalizeEmail({ yahoo_remove_subaddress: false });
const password = () => body('password').isString().withMessage('Password is required');
const newPassword = (field) =>
  body(field)
    .isString()
    .withMessage('Password is required')
    .isLength({ min: 8, max: 128 })
    .withMessage('Password must be 8–128 characters');

export const signupRules = [
  shortText(body('name'), 80, 'Name is required'),
  email(),
  newPassword('password'),
  body('upiId')
    .optional({ values: 'falsy' })
    .isString()
    .trim()
    .matches(/^[\w.-]{2,256}@[a-zA-Z][a-zA-Z]{2,64}$/)
    .withMessage('Enter a valid UPI ID, e.g. name@okaxis'),
];

/** Name and email from Google, by the same rules as the signup form. Null when it isn't usable. */
export async function cleanGoogleProfile({ name, email: address }) {
  const req = { body: { name, email: address } };
  await email().run(req);
  if (!validationResult(req).isEmpty()) return null;
  const nameOk = (await shortText(body('name'), 80, 'Name').run(req)).isEmpty();
  // No name we can show: the part before the @, which people can change in their profile.
  return { email: req.body.email, name: nameOk ? req.body.name : req.body.email.split('@')[0] };
}

export const signupCodeRules = [
  body('code')
    .isString()
    .bail()
    .customSanitizer((v) => v.replace(/[\s-]/g, ''))
    .matches(/^\d{6}$/)
    .withMessage('Type the 6 numbers from the email'),
];

export const loginRules = [email(), password().notEmpty()];

export const forgotPasswordRules = [email()];

export const resetPasswordRules = [
  body('token').isString().isLength({ min: 20, max: 200 }).withMessage('Reset link is invalid'),
  newPassword('newPassword'),
];
