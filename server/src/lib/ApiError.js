/**
 * The only error type services should throw for expected failures.
 * errorHandler turns it into: { success: false, error: { code, message, details } }
 */
export class ApiError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }

  static badRequest(message = 'Bad request', details, code = 'BAD_REQUEST') {
    return new ApiError(400, code, message, details);
  }
  static validation(details) {
    return new ApiError(400, 'VALIDATION_ERROR', 'Some fields are invalid', details);
  }
  static unauthorized(message = 'Please log in', code = 'UNAUTHORIZED') {
    return new ApiError(401, code, message);
  }
  static forbidden(message = 'You are not allowed to do this', code = 'FORBIDDEN') {
    return new ApiError(403, code, message);
  }
  static notFound(what = 'Resource') {
    return new ApiError(404, 'NOT_FOUND', `${what} not found`);
  }
  static conflict(message, code = 'CONFLICT', details) {
    return new ApiError(409, code, message, details);
  }
  /** The first try did arrive, but what is sent now is something else. */
  static alreadySaved(what) {
    return ApiError.conflict(
      `${what} was saved the first time. Close this to see it`,
      'ALREADY_SAVED',
    );
  }
  static notImplemented(feature = 'This endpoint') {
    return new ApiError(501, 'NOT_IMPLEMENTED', `${feature} is not implemented yet`);
  }
}
