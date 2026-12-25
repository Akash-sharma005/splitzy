import { env } from '../../config/env.js';
import { asyncHandler } from '../../lib/asyncHandler.js';
import { logger } from '../../lib/logger.js';
import { GOOGLE_COOKIE } from '../../lib/tokens.js';
import { baseCookie, requestMeta, setAuthCookies } from './auth.controller.js';
import * as googleService from './google.service.js';

// "Lax" on purpose: the browser must send it along when it comes back from Google.
const googleCookie = { ...baseCookie, path: '/api/v1/auth/google' };

/** Back to the form it started from. The page turns `reason` into words (client: lib/google.js). */
function backToForm(res, reason, { from, redirect } = {}) {
  const query = new URLSearchParams({ google: reason });
  if (redirect) query.set('redirect', redirect);
  res.redirect(`${env.clientUrl}/${from === 'signup' ? 'signup' : 'login'}?${query}`);
}

export const start = asyncHandler(async (req, res) => {
  const trip = googleService.tripFrom(req.query);
  if (!googleService.isReady()) return backToForm(res, 'off', trip);
  const { url, token } = googleService.startTrip(trip);
  res.cookie(GOOGLE_COOKIE, token, {
    ...googleCookie,
    maxAge: googleService.TRIP_MINUTES * 60 * 1000,
  });
  res.redirect(url);
});

export const callback = asyncHandler(async (req, res) => {
  const trip = googleService.readTrip(req.cookies[GOOGLE_COOKIE]);
  res.clearCookie(GOOGLE_COOKIE, googleCookie); // works once
  try {
    const { tokens, isNew } = await googleService.finishTrip(trip, req.query, requestMeta(req));
    setAuthCookies(res, tokens);
    res.redirect(env.clientUrl + (trip.redirect ?? (isNew ? '/welcome' : '/app')));
  } catch (err) {
    // This is a page someone looks at, so every problem goes back to the form in plain words.
    const reason = err instanceof googleService.GoogleProblem ? err.reason : 'failed';
    if (reason === 'failed') logger.error({ err: err.message }, 'Google login failed');
    backToForm(res, reason, trip ?? {});
  }
});
