import { ApiError } from '../../lib/ApiError.js';

// Balances are CALCULATED, never stored.
//
//   balance = paid − share of expenses + confirmed settlements sent − confirmed settlements received
//
// Positive → is owed money. Negative → owes money. All balances in a group sum to 0.
// Implement with one aggregation over { group, isDeleted: false } expenses and
// { group, status: 'confirmed' } settlements, then simplifyDebts() in code.

/** @returns {Promise<Record<string, number>>} userId → net paise */
export async function calculateGroupBalances(_groupId, { session: _session } = {}) {
  throw ApiError.notImplemented('Balances');
}

export async function getMemberBalance(_groupId, _userId) {
  // Used by leave/remove/delete group (must be 0).
  throw ApiError.notImplemented('Member balance');
}

export async function getGroupBalances(_group) {
  throw ApiError.notImplemented('Balances');
}
export async function getSimplified(_group) {
  throw ApiError.notImplemented('Simplified balances');
}
export async function getMyBalances(_group, _userId) {
  // What I owe / am owed, person by person (from the simplified list).
  throw ApiError.notImplemented('My balances');
}
