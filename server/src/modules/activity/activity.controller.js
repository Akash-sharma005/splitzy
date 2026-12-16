import { asyncHandler } from '../../lib/asyncHandler.js';
import { parsePagination } from '../../lib/pagination.js';
import { ok } from '../../lib/respond.js';
import * as s from './activity.service.js';

export const groupTimeline = asyncHandler(async (req, res) =>
  ok(res, await s.listGroupActivity(req.group, parsePagination(req.query))),
);
export const expenseHistory = asyncHandler(async (req, res) =>
  ok(res, await s.getExpenseHistory(req.group, req.params.expenseId)),
);
export const mine = asyncHandler(async (req, res) =>
  ok(res, await s.listMyActivity(req.user.id, parsePagination(req.query))),
);
