import mongoose from 'mongoose';
import { ActivityLog } from '../modules/activity/activityLog.model.js';
import { AuthEvent } from '../modules/auth/authEvent.model.js';
import { Expense } from '../modules/expenses/expense.model.js';
import { startTestDb, stopTestDb, clearTestDb } from './db.js';

// The last safety nets, inside the models. They depend on how Mongoose runs hooks,
// so they are checked on their own: an update of Mongoose must not switch them off.
beforeAll(startTestDb);
afterEach(clearTestDb);
afterAll(stopTestDb);

const someone = new mongoose.Types.ObjectId();
const expense = (amounts) => ({
  group: new mongoose.Types.ObjectId(),
  description: 'Hotel',
  paidBy: someone,
  createdBy: someone,
  amountPaise: 1000,
  splitType: 'exact',
  splits: amounts.map((amountPaise) => ({ user: new mongoose.Types.ObjectId(), amountPaise })),
});

test('an expense whose splits do not add up is never saved', async () => {
  await expect(Expense.create(expense([500, 499]))).rejects.toThrow('Splits add up to 999');
  expect(await Expense.countDocuments()).toBe(0);

  const good = await Expense.create(expense([500, 500]));
  good.splits[0].amountPaise = 501;
  await expect(good.save()).rejects.toThrow('Splits add up to 1001');
  expect((await Expense.findById(good._id)).splits[0].amountPaise).toBe(500);
});

test('paise that are not whole numbers are refused', async () => {
  await expect(Expense.create(expense([500.5, 499.5]))).rejects.toThrow('Must be integer paise');
});

test.each([
  ['Activity logs', ActivityLog],
  ['Auth events', AuthEvent],
])('%s can not be changed or deleted', async (_name, Model) => {
  const id = { _id: someone };
  for (const change of [
    () => Model.updateOne(id, { $set: { type: 'x' } }),
    () => Model.updateMany({}, { $set: { type: 'x' } }),
    () => Model.findOneAndUpdate(id, { $set: { type: 'x' } }),
    () => Model.deleteOne(id),
    () => Model.deleteMany({}),
    () => Model.findOneAndDelete(id),
  ]) {
    await expect(change().exec()).rejects.toThrow('append-only');
  }
});
