import rateLimit from 'express-rate-limit';
import { env } from '../config/env.js';

const make = (windowMinutes, limit, message = 'Too many attempts, please try again later') =>
  rateLimit({
    windowMs: windowMinutes * 60 * 1000,
    limit,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    skip: () => env.isTest,
    handler: (_req, res) =>
      res.status(429).json({
        success: false,
        error: { code: 'RATE_LIMITED', message },
      }),
  });

export const authLimiter = make(15, 20, 'Too many attempts. Please wait 15 minutes and try again.'); // login, signup
export const resetLimiter = make(
  15,
  5,
  'Too many reset requests. Please wait 15 minutes and try again.',
); // forgot / reset password
export const inviteLimiter = make(15, 60); // invite preview / join
export const apiLimiter = make(1, 300); // general safety net
