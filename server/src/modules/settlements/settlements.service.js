import { ApiError } from '../../lib/ApiError.js';

// "I've paid → Confirm" flow. Rules from the architecture doc:
//  - Create: payer = req.user, `to` must be an active member; status 'pending'.
//    Notify receiver + emitToUser(to, SETTLEMENT_REQUESTED).
//  - Confirm/reject: receiver only, and ONLY while still pending — use a conditional update:
//      Settlement.findOneAndUpdate({ _id, to: userId, status: 'pending' }, { status: 'confirmed', confirmedAt })
//    null result → 409 ALREADY_HANDLED. So double-tapping can't confirm twice.
//  - Confirm + notification + activity log in one transaction; then emit to payer's user room + group room.
//  - Cancel: payer only, pending only.
//  - Only CONFIRMED settlements count in balances.

export async function getPayInfo(_group, _payerId, _toUserId) {
  // TODO: amount I owe `to` (balances.service), receiver's upiId → buildUpiLinks(), QR payload = links.upi
  throw ApiError.notImplemented('Pay info');
}
export async function createSettlement(_group, _payerId, _input) {
  throw ApiError.notImplemented('Record payment');
}
export async function listSettlements(_group, _filters, _pagination) {
  throw ApiError.notImplemented('List settlements');
}
export async function confirmSettlement(_group, _userId, _settlementId) {
  throw ApiError.notImplemented('Confirm payment');
}
export async function rejectSettlement(_group, _userId, _settlementId) {
  throw ApiError.notImplemented('Reject payment');
}
export async function cancelSettlement(_group, _userId, _settlementId) {
  throw ApiError.notImplemented('Cancel payment');
}
export async function listPendingForMe(_userId) {
  throw ApiError.notImplemented('Pending confirmations');
}
