import { ApiError } from '../../lib/ApiError.js';
import { sendWeeklyReminders } from '../reminders/weeklyReminders.js';
import { checkAllBudgets } from '../reminders/budgetAlerts.js';

export const sendReminders = () => sendWeeklyReminders();
/** Alerts go out as soon as an expense is saved. This only catches one that got lost. */
export const budgetAlerts = () => checkAllBudgets();

export async function refreshRates() {
  // TODO: runOnce('refresh-rates', indiaDay(), currency.service.refreshRates)
  throw ApiError.notImplemented('Refresh rates job');
}
