import { ApiError } from '../lib/ApiError.js';
import { ACCESS_COOKIE } from '../lib/tokens.js';
import { readAccessToken } from '../modules/auth/session.model.js';

/**
 * Reads the access token from its httpOnly cookie and sets req.user = { id }.
 * Idempotent: safe to apply more than once on the same request.
 */
export async function requireAuth(req, _res, next) {
  if (req.user) return next();
  const token = req.cookies?.[ACCESS_COOKIE];
  if (!token) return next(ApiError.unauthorized());
  try {
    const login = await readAccessToken(token);
    // The client's apiClient sees TOKEN_EXPIRED, calls /auth/refresh, then retries.
    if (!login) return next(ApiError.unauthorized('Session expired', 'TOKEN_EXPIRED'));
    req.user = { id: login.userId };
    return next();
  } catch (err) {
    return next(err);
  }
}
