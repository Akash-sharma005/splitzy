import { asyncHandler } from '../../lib/asyncHandler.js';
import { parsePagination } from '../../lib/pagination.js';
import { ok, created } from '../../lib/respond.js';
import * as s from './settlements.service.js';

export const payInfo = asyncHandler(async (req, res) =>
  ok(res, await s.getPayInfo(req.group, req.user.id, req.query.to)),
);
export const create = asyncHandler(async (req, res) =>
  created(res, await s.createSettlement(req.group, req.user.id, req.body)),
);
export const list = asyncHandler(async (req, res) => {
  const { items, meta } = await s.listSettlements(
    req.group,
    req.user.id,
    { status: req.query.status },
    parsePagination(req.query),
  );
  ok(res, items, { meta });
});
export const confirm = asyncHandler(async (req, res) =>
  ok(res, await s.confirmSettlement(req.group, req.user.id, req.params.id)),
);
export const reject = asyncHandler(async (req, res) =>
  ok(res, await s.rejectSettlement(req.group, req.user.id, req.params.id)),
);
export const cancel = asyncHandler(async (req, res) =>
  ok(res, await s.cancelSettlement(req.group, req.user.id, req.params.id)),
);
export const pending = asyncHandler(async (req, res) =>
  ok(res, await s.listPendingForMe(req.user.id)),
);
