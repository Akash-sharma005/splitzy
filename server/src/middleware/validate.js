import { param, query, validationResult } from 'express-validator';
import { ApiError } from '../lib/ApiError.js';

/** validate([...chains]) → runs express-validator chains, then fails with VALIDATION_ERROR. */
export function validate(chains) {
  return [
    ...chains,
    (req, _res, next) => {
      const result = validationResult(req);
      if (result.isEmpty()) return next();
      const details = result.array().map((e) => ({ field: e.path, message: e.msg }));
      next(ApiError.validation(details));
    },
  ];
}

/** Common chains */
export const idParam = (name) => param(name).isMongoId().withMessage(`Invalid ${name}`);
export const paginationQuery = [
  query('page').optional().isInt({ min: 1 }).toInt(),
  query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
];
