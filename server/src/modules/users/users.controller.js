import { asyncHandler } from '../../lib/asyncHandler.js';
import { ok } from '../../lib/respond.js';
import { setAuthCookies } from '../auth/auth.controller.js';
import * as photosService from './photos.service.js';
import * as usersService from './users.service.js';

export const updateMe = asyncHandler(async (req, res) => {
  ok(res, { user: await usersService.updateProfile(req.user.id, req.body) });
});

export const changePassword = asyncHandler(async (req, res) => {
  const tokens = await usersService.changePassword(req.user.id, req.body, {
    ip: req.ip,
    userAgent: req.get('user-agent'),
  });
  setAuthCookies(res, tokens);
  ok(res, { changed: true });
});

export const savePhoto = asyncHandler(async (req, res) => {
  ok(res, { user: await photosService.savePhoto(req.user.id, req.file?.buffer) });
});

export const removePhoto = asyncHandler(async (req, res) => {
  ok(res, { user: await photosService.removePhoto(req.user.id) });
});

/** Public like any picture on the web, but nobody can guess the address. It never changes. */
export const photo = asyncHandler(async (req, res) => {
  const data = await photosService.getPhoto(req.params.key);
  res.set('Cache-Control', 'private, max-age=31536000, immutable').type('jpeg').send(data);
});

export const summary = asyncHandler(async (req, res) => {
  ok(res, await usersService.getSummary(req.user.id));
});

export const friends = asyncHandler(async (req, res) => {
  ok(res, await usersService.getFriends(req.user.id));
});
