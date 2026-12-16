import { Router } from 'express';
import { requireJobSecret } from '../../middleware/jobAuth.js';
import * as c from './jobs.controller.js';

// Called by the external scheduler (.github/workflows/jobs.yml), never by browsers.
const router = Router();

router.post('/jobs/send-reminders', requireJobSecret, c.sendReminders);
router.post('/jobs/budget-alerts', requireJobSecret, c.budgetAlerts);
router.post('/jobs/refresh-rates', requireJobSecret, c.refreshRates);

export default router;
