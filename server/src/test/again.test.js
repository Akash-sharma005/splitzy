import mongoose from 'mongoose';
import { Expense } from '../modules/expenses/expense.model.js';
import { Group } from '../modules/groups/group.model.js';
import { Notification } from '../modules/notifications/notification.model.js';
import { Settlement } from '../modules/settlements/settlement.model.js';
import { startTestDb, stopTestDb, clearTestDb } from './db.js';
import { API, trip } from './helpers.js';

// The internet drops just after saving, so the answer never arrives and people save again. The
// app sends the same id, and it must count once.

beforeAll(startTestDb);
afterEach(clearTestDb);
afterAll(stopTestDb);

const newId = () => String(new mongoose.Types.ObjectId());
const codeOf = (res) => [res.status, res.body.error?.code];

describe('an expense sent again', () => {
  test('is saved once, and tells friends once', async () => {
    const { akash, priya, url, body } = await trip();
    const sent = { ...body(akash, 1001, [priya, akash]), id: newId() };
    const save = (data = sent) => akash.agent.post(`${url}/expenses`).send(data);
    const first = await save().expect(201);
    expect(first.body.data.id).toBe(sent.id);
    expect((await save().expect(201)).body.data).toEqual(first.body.data);
    const more = await Promise.all(Array.from({ length: 4 }, () => save()));
    expect(more.map((r) => r.status)).toEqual(Array(4).fill(201));
    expect(await Expense.countDocuments()).toBe(1);
    expect(await Notification.countDocuments({ type: 'expense_added' })).toBe(1);
  });

  test('five at the same moment are one', async () => {
    const { akash, priya, url, body } = await trip();
    const sent = { ...body(akash, 1000, [akash, priya]), id: newId() };
    const all = await Promise.all(
      Array.from({ length: 5 }, () => akash.agent.post(`${url}/expenses`).send(sent)),
    );
    expect(all.map((r) => r.status)).toEqual(Array(5).fill(201));
    expect(await Expense.countDocuments()).toBe(1);
  });

  test('with something changed is not saved over the first one: it says so', async () => {
    const { akash, priya, rohit, url, body } = await trip();
    const sent = { ...body(akash, 1000, [akash, priya]), id: newId() };
    const save = (change) => akash.agent.post(`${url}/expenses`).send({ ...sent, ...change });
    await save().expect(201);
    for (const change of [
      { amountPaise: 2000 },
      { description: 'Taxi' },
      { paidBy: priya.id },
      { splits: [{ user: akash.id }, { user: rohit.id }] },
      { category: 'food' },
      { date: '2024-02-29' },
    ]) {
      expect(codeOf(await save(change))).toEqual([409, 'ALREADY_SAVED']);
    }
    expect((await Expense.find().lean()).map((e) => e.amountPaise)).toEqual([1000]);
  });

  test('still works when someone in it left meanwhile, and not when it was deleted', async () => {
    const { akash, priya, url, body, pay } = await trip();
    const sent = { ...body(akash, 1000, [priya]), id: newId() };
    const save = () => akash.agent.post(`${url}/expenses`).send(sent);
    await save().expect(201);
    const p = (await pay(priya, akash, 1000)).body.data;
    await akash.agent.post(`${url}/settlements/${p.id}/confirm`).expect(200);
    await priya.agent.post(`${url}/leave`).expect(200);
    await save().expect(201);

    const other = { ...body(akash, 500, [akash]), id: newId() };
    await akash.agent.post(`${url}/expenses`).send(other).expect(201);
    await akash.agent.delete(`${url}/expenses/${other.id}`).expect(200);
    expect(codeOf(await akash.agent.post(`${url}/expenses`).send(other))).toEqual([
      409,
      'ALREADY_SAVED',
    ]);
  });

  test('someone else’s id gives nothing away and changes nothing', async () => {
    const { akash, priya, mallory, url, body } = await trip();
    const sent = { ...body(akash, 1000, [akash]), description: 'Secret gift', id: newId() };
    await akash.agent.post(`${url}/expenses`).send(sent).expect(201);
    const own = (await mallory.agent.post(`${API}/groups`).send({ name: 'Mine' })).body.data;
    const theirs = { ...body(mallory, 5, [mallory]), id: sent.id };
    for (const res of [
      await mallory.agent.post(`${API}/groups/${own.id}/expenses`).send(theirs),
      await priya.agent.post(`${url}/expenses`).send({ ...sent, amountPaise: 1 }),
    ]) {
      expect(codeOf(res)).toEqual([409, 'DUPLICATE']);
      expect(JSON.stringify(res.body)).not.toMatch(/Secret/);
    }
    expect((await Expense.find().lean()).map((e) => [e.amountPaise, e.description])).toEqual([
      [1000, 'Secret gift'],
    ]);
  });

  test.each([[{ $ne: null }], [['a'.repeat(24)]], ['short'], [5], [null]])(
    'a strange id (%j) is refused',
    async (id) => {
      const { akash, url, body } = await trip();
      const make = (path, data) => akash.agent.post(path).send({ ...data, id });
      await make(`${url}/expenses`, body(akash, 100, [akash])).expect(400);
      await make(`${API}/groups`, { name: 'x' }).expect(400);
      await make(`${url}/settlements`, { to: akash.id, amountPaise: 1 }).expect(400);
    },
  );
});

describe('an edit sent again', () => {
  test('is fine when it is my own, but never hides someone else’s', async () => {
    const { akash, priya, url, spend } = await trip();
    const e = (await spend(akash, 1000, [akash, priya])).body.data;
    const edit = (u, data) => u.agent.patch(`${url}/expenses/${e.id}`).send(data);
    await edit(akash, { version: 1, amountPaise: 2000 }).expect(200);
    const again = await edit(akash, { version: 1, amountPaise: 2000 }).expect(200);
    expect(again.body.data).toMatchObject({ version: 2, amountPaise: 2000 });
    expect(codeOf(await edit(akash, { version: 1, amountPaise: 3000 }))).toEqual([
      409,
      'VERSION_CONFLICT',
    ]);
    await priya.agent.post(`${url}/leave`).expect(409); // still has a balance: nothing moved
    await akash.agent.patch(`${url}/members/${priya.id}`).send({ role: 'admin' }).expect(200);
    await edit(priya, { version: 2, amountPaise: 5000 }).expect(200);
    expect(codeOf(await edit(akash, { version: 2, amountPaise: 5000 }))[0]).toBe(409);
  });
});

describe('a group or payment sent again', () => {
  test('makes one group', async () => {
    const { akash } = await trip();
    const sent = { id: newId(), name: 'Flat 302', type: 'flat' };
    const make = (data = sent) => akash.agent.post(`${API}/groups`).send(data);
    const all = await Promise.all([make(), make(), make()]);
    expect(all.map((r) => [r.status, r.body.data.id])).toEqual(Array(3).fill([201, sent.id]));
    expect(await Group.countDocuments({ name: 'Flat 302' })).toBe(1);
    expect(codeOf(await make({ ...sent, name: 'Flat 303' }))).toEqual([409, 'ALREADY_SAVED']);
  });

  test('makes one payment, also when it was answered in between', async () => {
    const { akash, priya, url, spend } = await trip();
    await spend(akash, 1000, [priya]);
    const sent = { id: newId(), to: akash.id, amountPaise: 400, method: 'cash' };
    const send = (data = sent) => priya.agent.post(`${url}/settlements`).send(data);
    await send().expect(201);
    await send().expect(201);
    await akash.agent.post(`${url}/settlements/${sent.id}/confirm`).expect(200);
    expect((await send().expect(201)).body.data.status).toBe('confirmed');
    expect(codeOf(await send({ ...sent, amountPaise: 500 }))).toEqual([409, 'ALREADY_SAVED']);
    expect(await Settlement.countDocuments()).toBe(1);
    expect(await Notification.countDocuments({ type: 'settlement_requested' })).toBe(1);
  });
});
