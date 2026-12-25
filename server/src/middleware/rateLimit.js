import rateLimit from 'express-rate-limit';
import { env } from '../config/env.js';

/** One visitor. A home gets a whole block of IPv6 addresses, so those count as one. */
const visitor = (req) => {
  const ip = String(req.ip ?? '').slice(0, 45);
  return ip.includes(':') && !ip.includes('.') ? ip.split(':').slice(0, 4).join(':') : ip;
};
/** One account, whoever is asking. Use it after the email was checked. */
const account = (req) => `email:${req.body.email}`;

const make = (
  windowMinutes,
  limit,
  message = 'Too many attempts, please try again later',
  options = {},
) =>
  rateLimit({
    windowMs: windowMinutes * 60 * 1000,
    limit,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    keyGenerator: visitor,
    skip: () => env.isTest && !process.env.TEST_RATE_LIMITS,
    handler: (_req, res) =>
      res.status(429).json({
        success: false,
        error: { code: 'RATE_LIMITED', message },
      }),
    ...options,
  });

const WAIT = 'Too many attempts. Please wait 15 minutes and try again.';
const WAIT_CODES = 'We sent too many codes to this email. Please wait an hour and try again.';
const WAIT_RESET = 'Too many reset requests. Please wait 15 minutes and try again.';
const onlyWrong = { skipSuccessfulRequests: true };

export const signupLimiter = make(15, 20, WAIT);
// Codes emailed to one person: signing up and "Send again" together.
export const accountSignupLimiter = make(60, 10, WAIT_CODES, {
  keyGenerator: (req) => `email:${req.signup?.email ?? req.body.email}`,
});
export const codeLimiter = make(15, 30, WAIT, onlyWrong); // typing the code
// Only wrong passwords count, so friends on one Wi-Fi don't lock each other out.
export const loginLimiter = make(15, 20, WAIT, onlyWrong);
export const accountLoginLimiter = make(15, 20, WAIT, { ...onlyWrong, keyGenerator: account });
// Coming back from Google. This one is a page, not a call from the app, so it can't answer in JSON.
export const googleLimiter = make(15, 60, WAIT, {
  handler: (_req, res) => res.redirect(`${env.clientUrl}/login?google=busy`),
});
export const resetLimiter = make(15, 5, WAIT_RESET); // forgot / reset password
export const accountResetLimiter = make(15, 5, WAIT_RESET, { keyGenerator: account }); // emails to one person
export const passwordLimiter = make(15, 10, WAIT, {
  ...onlyWrong,
  keyGenerator: (req) => `user:${req.user.id}`,
}); // change password
export const inviteLimiter = make(15, 60); // invite preview / join
export const apiLimiter = make(1, 600); // general safety net; phones on one mobile network share an address
