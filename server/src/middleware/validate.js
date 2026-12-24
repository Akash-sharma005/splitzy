import { body, param, query, validationResult } from 'express-validator';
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

/** One value, not a list: the checks for numbers and dates let a list through. */
export const single = (chain) => chain.not().isArray().withMessage('Send one value').bail();

/** An id. Always in small letters, because "AB12" and "ab12" are the same id to MongoDB. */
export const isId = (chain, message = 'Invalid id') =>
  chain.isString().bail().isMongoId().withMessage(message).bail().toLowerCase();
export const idParam = (name) => isId(param(name), `Invalid ${name}`);
/**
 * The id the app picked for something new. It keeps the same one when it has to send again, so
 * a lost answer never saves the same thing twice.
 */
export const newIdRule = () => isId(body('id').optional());

// Characters that break a line or turn text around, and what a name needs to be seen.
const HIDDEN = /[\p{Cc}\u202a-\u202e\u2066-\u2069]/gu;
const VISIBLE = /[\p{L}\p{N}\p{P}\p{S}]/u;

/** One line of text people can see, like a name. */
export const shortText = (chain, max, message) =>
  chain
    .isString()
    .withMessage(message)
    .bail()
    .customSanitizer((text) => text.replace(HIDDEN, ' '))
    .trim()
    .isLength({ min: 1, max })
    .withMessage(message)
    .matches(VISIBLE)
    .withMessage(message);
export const paginationQuery = [
  single(query('page').optional()).isInt({ min: 1, max: 1_000_000 }).toInt(),
  single(query('limit').optional()).isInt({ min: 1, max: 100 }).toInt(),
];
