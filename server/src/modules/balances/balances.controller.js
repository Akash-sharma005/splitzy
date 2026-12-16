import { asyncHandler } from '../../lib/asyncHandler.js';
import { ok } from '../../lib/respond.js';
import * as s from './balances.service.js';

export const all = asyncHandler(async (req, res) => ok(res, await s.getGroupBalances(req.group)));
export const simplified = asyncHandler(async (req, res) =>
  ok(res, await s.getSimplified(req.group)),
);
export const mine = asyncHandler(async (req, res) =>
  ok(res, await s.getMyBalances(req.group, req.user.id)),
);
