import { ApiError } from '../lib/ApiError.js';
import { ACCESS_COOKIE, verifyAccessToken } from '../lib/tokens.js';

/**
 * Reads the access token from its httpOnly cookie and sets req.user = { id }.
 * Idempotent: safe to apply more than once on the same request.
 */
export function requireAuth(req, _res, next) {
  if (req.user) return next();
  const token = req.cookies?.[ACCESS_COOKIE];
  if (!token) return next(ApiError.unauthorized());
  try {
    const payload = verifyAccessToken(token);
    req.user = { id: payload.sub };
    return next();
  } catch {
    // The client's apiClient sees TOKEN_EXPIRED, calls /auth/refresh, then retries.
    return next(ApiError.unauthorized('Session expired', 'TOKEN_EXPIRED'));
  }
}
