import { asyncHandler } from '../../lib/asyncHandler.js';
import { ok } from '../../lib/respond.js';
import * as s from './insights.service.js';

export const budget = asyncHandler(async (req, res) => ok(res, await s.getBudget(req.group)));
export const group = asyncHandler(async (req, res) => ok(res, await s.getGroupInsights(req.group)));
export const mine = asyncHandler(async (req, res) =>
  ok(res, await s.getMyMonthlyInsights(req.user.id, req.query.month)),
);
