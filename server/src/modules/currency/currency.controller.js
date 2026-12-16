import { asyncHandler } from '../../lib/asyncHandler.js';
import { ok } from '../../lib/respond.js';
import * as s from './currency.service.js';

export const supported = (_req, res) => ok(res, s.listSupported());
export const rate = asyncHandler(async (req, res) =>
  ok(res, await s.getRate(req.query.from, req.query.to)),
);
