import { asyncHandler } from '../../lib/asyncHandler.js';
import { ok } from '../../lib/respond.js';
import * as usersService from './users.service.js';

export const updateMe = asyncHandler(async (req, res) => {
  ok(res, { user: await usersService.updateProfile(req.user.id, req.body) });
});

export const changePassword = asyncHandler(async (req, res) => {
  await usersService.changePassword(req.user.id, req.body, {
    ip: req.ip,
    userAgent: req.get('user-agent'),
  });
  ok(res, { changed: true });
});

export const summary = asyncHandler(async (req, res) => {
  ok(res, await usersService.getSummary(req.user.id));
});

export const friends = asyncHandler(async (req, res) => {
  ok(res, await usersService.getFriends(req.user.id));
});
