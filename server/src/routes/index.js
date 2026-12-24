import { Router } from 'express';
import mongoose from 'mongoose';
import { requireAuth } from '../middleware/auth.js';
import { requireGroupMember } from '../middleware/groupMember.js';
import { apiLimiter } from '../middleware/rateLimit.js';

import authRoutes from '../modules/auth/auth.routes.js';
import usersRoutes from '../modules/users/users.routes.js';
import groupsRoutes from '../modules/groups/groups.routes.js';
import expensesRoutes from '../modules/expenses/expenses.routes.js';
import settlementsRoutes from '../modules/settlements/settlements.routes.js';
import balancesRoutes from '../modules/balances/balances.routes.js';
import activityRoutes from '../modules/activity/activity.routes.js';
import notificationsRoutes from '../modules/notifications/notifications.routes.js';
import currencyRoutes from '../modules/currency/currency.routes.js';
import insightsRoutes from '../modules/insights/insights.routes.js';
import remindersRoutes from '../modules/reminders/reminders.routes.js';
import jobsRoutes from '../modules/jobs/jobs.routes.js';

const router = Router();

router.get('/health', (_req, res) => {
  const db = mongoose.connection.readyState === 1 ? 'up' : 'down';
  res.status(db === 'up' ? 200 : 503).json({ success: db === 'up', data: { server: 'up', db } });
});

router.use(apiLimiter);

// Membership guard for EVERY /groups/:groupId/* route, before any module sees the request.
router.use('/groups/:groupId', requireAuth, requireGroupMember);

// Each module router declares full paths (relative to /api/v1), so routes are easy to grep.
router.use(authRoutes);
router.use(usersRoutes);
router.use(insightsRoutes);
router.use(groupsRoutes);
router.use(expensesRoutes);
router.use(settlementsRoutes);
router.use(balancesRoutes);
router.use(activityRoutes);
router.use(notificationsRoutes);
router.use(currencyRoutes);
router.use(remindersRoutes);
router.use(jobsRoutes);

export default router;
