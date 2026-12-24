import { asyncHandler } from '../../lib/asyncHandler.js';
import { created, ok } from '../../lib/respond.js';
import * as s from './reminders.service.js';

export const show = asyncHandler(async (req, res) =>
  ok(res, await s.getReminder(req.group, req.user.id, req.params.userId)),
);
export const send = asyncHandler(async (req, res) =>
  created(res, await s.sendReminder(req.group, req.user.id, req.params.userId)),
);
