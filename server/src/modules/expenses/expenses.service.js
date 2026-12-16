import { ApiError } from '../../lib/ApiError.js';

// Rules from the architecture doc:
//  - Every split user and paidBy must be an ACTIVE member of the group.
//  - Use calculateSplits() from @splitzy/shared; sum(splits) must equal amountPaise.
//  - Non-INR: originalAmount + currency → today's rate (currency.service) → amountPaise in INR.
//  - Edit: findOneAndUpdate({ _id, version }) with $inc version; mismatch → 409 VERSION_CONFLICT.
//  - Edit/delete/restore: creator or group admin only.
//  - Soft delete (isDeleted, deletedAt, deletedBy); restore flips it back.
//  - In ONE transaction (withTransaction): expense write + logActivity(... changes).
//  - After commit: notify members + emitToGroup(EXPENSE_*), then check trip budget thresholds.

export async function createExpense(_group, _userId, _input) {
  throw ApiError.notImplemented('Add expense');
}
export async function listExpenses(_group, _filters, _pagination) {
  throw ApiError.notImplemented('List expenses');
}
export async function getExpense(_group, _expenseId) {
  throw ApiError.notImplemented('Expense details');
}
export async function updateExpense(_group, _membership, _expenseId, _input) {
  throw ApiError.notImplemented('Edit expense');
}
export async function deleteExpense(_group, _membership, _expenseId) {
  throw ApiError.notImplemented('Delete expense');
}
export async function restoreExpense(_group, _membership, _expenseId) {
  throw ApiError.notImplemented('Restore expense');
}
export async function attachBill(_group, _userId, _expenseId, _file) {
  // TODO: uploadImage(file.buffer) from config/cloudinary.js; store url + publicId; delete the old one.
  throw ApiError.notImplemented('Upload bill photo');
}
export async function removeBill(_group, _membership, _expenseId) {
  throw ApiError.notImplemented('Remove bill photo');
}
