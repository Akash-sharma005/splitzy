import { asyncHandler } from '../../lib/asyncHandler.js';
import { ok } from '../../lib/respond.js';
import * as s from './insights.service.js';

export const budget = asyncHandler(async (req, res) => ok(res, await s.getBudget(req.group)));
export const group = asyncHandler(async (req, res) =>
  ok(res, await s.getGroupInsights(req.group, req.user.id)),
);
export const mine = asyncHandler(async (req, res) =>
  ok(res, await s.getMyMonthlyInsights(req.user.id, req.query.month)),
);
export const mineByCategory = asyncHandler(async (req, res) =>
  ok(res, await s.getMyCategoryExpenses(req.user.id, req.query.month, req.query.category)),
);
