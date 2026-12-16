import { asyncHandler } from '../../lib/asyncHandler.js';
import { parsePagination } from '../../lib/pagination.js';
import { ok } from '../../lib/respond.js';
import * as s from './notifications.service.js';

export const list = asyncHandler(async (req, res) =>
  ok(res, await s.listNotifications(req.user.id, parsePagination(req.query))),
);
export const read = asyncHandler(async (req, res) =>
  ok(res, await s.markRead(req.user.id, req.params.id)),
);
export const readAll = asyncHandler(async (req, res) => ok(res, await s.markAllRead(req.user.id)));
