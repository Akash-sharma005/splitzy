import { asyncHandler } from '../../lib/asyncHandler.js';
import { ok } from '../../lib/respond.js';
import * as s from './jobs.service.js';

export const sendReminders = asyncHandler(async (_req, res) => ok(res, await s.sendReminders()));
export const budgetAlerts = asyncHandler(async (_req, res) => ok(res, await s.budgetAlerts()));
export const refreshRates = asyncHandler(async (_req, res) => ok(res, await s.refreshRates()));
