import { asyncHandler } from '../../lib/asyncHandler.js';
import { parsePagination } from '../../lib/pagination.js';
import { ok, created } from '../../lib/respond.js';
import * as s from './expenses.service.js';

export const create = asyncHandler(async (req, res) =>
  created(res, await s.createExpense(req.group, req.user.id, req.body)),
);
export const list = asyncHandler(async (req, res) => {
  const { category, paidBy, from, to } = req.query;
  const { items, meta } = await s.listExpenses(
    req.group,
    { category, paidBy, from, to },
    parsePagination(req.query),
  );
  ok(res, items, { meta });
});
export const mine = asyncHandler(async (req, res) => {
  const { items, meta } = await s.listMyExpenses(req.user.id, parsePagination(req.query));
  ok(res, items, { meta });
});
export const get = asyncHandler(async (req, res) =>
  ok(res, await s.getExpense(req.group, req.params.expenseId)),
);
export const update = asyncHandler(async (req, res) =>
  ok(res, await s.updateExpense(req.group, req.membership, req.params.expenseId, req.body)),
);
export const remove = asyncHandler(async (req, res) =>
  ok(res, await s.deleteExpense(req.group, req.membership, req.params.expenseId)),
);
export const restore = asyncHandler(async (req, res) =>
  ok(res, await s.restoreExpense(req.group, req.membership, req.params.expenseId)),
);
export const uploadBill = asyncHandler(async (req, res) =>
  ok(res, await s.attachBill(req.group, req.user.id, req.params.expenseId, req.file)),
);
export const removeBill = asyncHandler(async (req, res) =>
  ok(res, await s.removeBill(req.group, req.membership, req.params.expenseId)),
);
