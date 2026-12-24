// Friendly words for the errors the auth endpoints can return.
const BY_CODE = {
  INVALID_CREDENTIALS: 'Email or password is incorrect.',
  CODE_EXPIRED: 'This code doesn’t work any more. Send a new one.',
  RATE_LIMITED: 'Too many attempts. Please wait a few minutes and try again.',
  EMAIL_TAKEN: 'An account with this email already exists. Try logging in.',
  RESET_TOKEN_INVALID: 'This link has expired or was already used.',
  NETWORK_ERROR: 'Could not reach Splitzy. Check your connection and try again.',
};

/** The message to show above the form for an ApiError (field errors are shown per field). */
export function authErrorMessage(error) {
  if (!error) return null;
  if (BY_CODE[error.code]) return BY_CODE[error.code];
  if (error.code === 'VALIDATION_ERROR') return 'Please fix the highlighted fields.';
  return error.message || 'Something went wrong. Please try again.';
}

/**
 * The error of a query, if there is nothing to show because of it. When only a refresh failed we
 * still have `data`, so an open form stays as it is. A 404 means it is gone, or not yours any more.
 */
export const blockingError = ({ data, error }) =>
  error && (data === undefined || error.status === 404) ? error : null;

/** Server field errors ({ field, message }[]) → { field: message }. */
export function fieldErrors(error) {
  const out = {};
  (error?.details || []).forEach((d) => {
    if (d?.field && !out[d.field]) out[d.field] = d.message;
  });
  return out;
}
