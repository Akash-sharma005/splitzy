import rateLimit from 'express-rate-limit';
import { env } from '../config/env.js';

const make = (windowMinutes, limit) =>
  rateLimit({
    windowMs: windowMinutes * 60 * 1000,
    limit,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    skip: () => env.isTest,
    handler: (_req, res) =>
      res.status(429).json({
        success: false,
        error: { code: 'RATE_LIMITED', message: 'Too many attempts, please try again later' },
      }),
  });

export const authLimiter = make(15, 20); // login, signup
export const inviteLimiter = make(15, 60); // invite preview / join
export const apiLimiter = make(1, 300); // general safety net
