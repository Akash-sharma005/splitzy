import crypto from 'node:crypto';
import { env } from '../config/env.js';
import { ApiError } from '../lib/ApiError.js';

/** Protects /jobs/* : the external scheduler sends the shared secret in `x-job-secret`. */
export function requireJobSecret(req, _res, next) {
  const given = Buffer.from(req.get('x-job-secret') || '');
  const expected = Buffer.from(env.jobSecret);
  if (given.length !== expected.length || !crypto.timingSafeEqual(given, expected)) {
    return next(ApiError.unauthorized('Invalid job secret'));
  }
  next();
}
