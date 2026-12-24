import mongoose from 'mongoose';
import multer from 'multer';
import { SplitError } from '@splitzy/shared';
import { ApiError } from '../lib/ApiError.js';
import { logger } from '../lib/logger.js';

export function notFoundHandler(req, _res, next) {
  next(new ApiError(404, 'ROUTE_NOT_FOUND', `No route for ${req.method} ${req.originalUrl}`));
}

/** Converts every error into: { success: false, error: { code, message, details } } */
export function errorHandler(err, req, res, _next) {
  const apiError = toApiError(err);
  if (apiError.status >= 500) {
    (req.log || logger).error({ err }, 'Unhandled error');
  }
  res.status(apiError.status).json({
    success: false,
    error: { code: apiError.code, message: apiError.message, details: apiError.details },
  });
}

function toApiError(err) {
  if (err instanceof ApiError) return err;
  if (err instanceof SplitError)
    return ApiError.badRequest(err.message, undefined, 'INVALID_SPLIT');
  if (err instanceof mongoose.Error.ValidationError) {
    return ApiError.validation(
      Object.values(err.errors).map((e) => ({ field: e.path, message: e.message })),
    );
  }
  if (err instanceof mongoose.Error.CastError) return ApiError.badRequest(`Invalid ${err.path}`);
  if (err?.code === 11000) {
    return ApiError.conflict('Already exists', 'DUPLICATE', {
      fields: Object.keys(err.keyValue || {}),
    });
  }
  if (err instanceof multer.MulterError)
    return ApiError.badRequest(err.message, undefined, 'UPLOAD_ERROR');
  if (err?.type === 'entity.parse.failed') return ApiError.badRequest('Invalid JSON body');
  if (err?.type === 'entity.too.large') {
    return new ApiError(413, 'TOO_LARGE', 'That is too much to send at once');
  }
  // Broken addresses (/photos/%E0%A4%A) and odd headers: the caller's mistake, not ours.
  if (err?.status >= 400 && err.status < 500)
    return new ApiError(err.status, 'BAD_REQUEST', 'Bad request');
  return new ApiError(500, 'INTERNAL_ERROR', 'Something went wrong');
}
