import { asyncHandler } from '../../lib/asyncHandler.js';
import { parsePagination } from '../../lib/pagination.js';
import { ok } from '../../lib/respond.js';
import * as s from './activity.service.js';

export const groupTimeline = asyncHandler(async (req, res) => {
  const page = parsePagination(req.query);
  const { items, meta } = await s.listGroupActivity(req.group, req.user.id, page);
  ok(res, items, { meta });
});
export const expenseHistory = asyncHandler(async (req, res) =>
  ok(res, await s.getExpenseHistory(req.group, req.params.expenseId)),
);
export const mine = asyncHandler(async (req, res) => {
  const page = parsePagination(req.query);
  const { items, meta } = await s.listMyActivity(req.user.id, req.query, page);
  ok(res, items, { meta });
});
