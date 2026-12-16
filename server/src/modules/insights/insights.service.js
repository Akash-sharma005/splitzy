import { ApiError } from '../../lib/ApiError.js';

// Read-only aggregations over non-deleted expenses. No model of its own.

export async function getBudget(_group) {
  // TODO: { budgetPaise, spentPaise, remainingPaise, percentUsed } — trip groups only.
  throw ApiError.notImplemented('Trip budget');
}
export async function getGroupInsights(_group) {
  // TODO: { byCategory, byMember, overTime }
  throw ApiError.notImplemented('Group insights');
}
export async function getMyMonthlyInsights(_userId, _month) {
  // TODO: my share (splits.amountPaise for me) by category for YYYY-MM.
  throw ApiError.notImplemented('Monthly insights');
}
