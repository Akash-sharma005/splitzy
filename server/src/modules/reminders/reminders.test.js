import request from 'supertest';
import { createApp } from '../../app.js';
import { env } from '../../config/env.js';
import { indiaDay, indiaWeek } from '../../lib/indiaTime.js';
import { startTestDb, stopTestDb, clearTestDb } from '../../test/db.js';
import { Expense } from '../expenses/expense.model.js';
import { Group } from '../groups/group.model.js';
import { JobRun } from '../jobs/jobRun.model.js';
import { Notification } from '../notifications/notification.model.js';
import { findDues } from './weeklyReminders.js';
import { signUpWith } from '../../test/signup.js';

const app = createApp();
const API = '/api/v1';

beforeAll(startTestDb);
afterEach(clearTestDb);
afterAll(stopTestDb);

async function signUp(name) {
  const agent = request.agent(app);
  const res = await signUpWith(agent, {
    name,
    email: `${name.toLowerCase()}@example.com`,
    password: 'correct-horse',
  });
  return { agent, id: res.body.data.user.id, name };
}

async function makeGroup(input, [owner, ...others]) {
  const res = await owner.agent.post(`${API}/groups`).send(input).expect(201);
  const { id } = res.body.data;
  const link = await owner.agent.get(`${API}/groups/${id}/invite-link`);
  for (const u of others) {
    await u.agent.post(`${API}/invites/${link.body.data.token}/join`).expect(200);
  }
  return id;
}

async function spend(payer, groupId, amountPaise, users) {
  const res = await payer.agent
    .post(`${API}/groups/${groupId}/expenses`)
    .send({
      description: 'Hotel',
      amountPaise,
      paidBy: payer.id,
      splitType: 'equal',
      splits: users.map((u) => ({ user: u.id })),
    })
    .expect(201);
  return res.body.data;
}

const remindUrl = (groupId, friend) => `${API}/groups/${groupId}/reminders/${friend.id}`;

/** In Goa Trip, Akash and Rohit each owe Priya ₹300. Sam is not in the group. */
async function trip() {
  const [akash, priya, rohit, sam] = await Promise.all(
    ['Akash', 'Priya', 'Rohit', 'Sam'].map(signUp),
  );
  const id = await makeGroup({ name: 'Goa Trip', type: 'trip' }, [akash, priya, rohit]);
  await spend(priya, id, 90000, [akash, priya, rohit]);
  await Notification.deleteMany({});
  return { akash, priya, rohit, sam, id };
}

describe('reminding a friend', () => {
  test('tells the friend how much, with a link to pay', async () => {
    const { akash, priya, id } = await trip();
    const before = await priya.agent.get(remindUrl(id, akash)).expect(200);
    expect(before.body.data).toMatchObject({
      to: { id: akash.id, name: 'Akash' },
      group: { id, name: 'Goa Trip' },
      amountPaise: 30000,
      saysPaid: false,
      remindedToday: false,
    });
    expect(JSON.stringify(before.body)).not.toMatch(/@example/);

    const res = await priya.agent.post(remindUrl(id, akash)).expect(201);
    expect(res.body.data.remindedToday).toBe(true);
    const notes = await Notification.find().lean();
    expect(notes).toHaveLength(1);
    expect(String(notes[0].user)).toBe(akash.id);
    expect(notes[0]).toMatchObject({
      type: 'reminder',
      message: 'Priya is waiting for ₹300 in Goa Trip',
      link: `/app/groups/${id}?pay=${id}.${priya.id}`,
    });
  });

  test('once a day for each friend, even when tapped twice', async () => {
    const { akash, priya, rohit, id } = await trip();
    const tap = () => priya.agent.post(remindUrl(id, akash));
    const both = await Promise.all([tap(), tap()]);
    expect(both.map((r) => r.status).sort()).toEqual([201, 409]);
    expect(both.find((r) => r.status === 409).body.error.code).toBe('ALREADY_REMINDED');
    await priya.agent.post(remindUrl(id, rohit)).expect(201);
    expect(await Notification.countDocuments()).toBe(2);

    const yesterday = indiaDay(new Date(Date.now() - 24 * 60 * 60 * 1000));
    await JobRun.updateMany({}, { period: yesterday });
    await tap().expect(201);
  });

  test('only for money they owe me', async () => {
    const { akash, priya, rohit, sam, id } = await trip();
    for (const [me, friend] of [
      [akash, priya], // I owe Priya, not the other way round
      [akash, rohit],
    ]) {
      const res = await me.agent.post(remindUrl(id, friend)).expect(409);
      expect(res.body.error.code).toBe('NOTHING_OWED');
    }
    await priya.agent.post(remindUrl(id, priya)).expect(404);
    await priya.agent.post(remindUrl(id, sam)).expect(404);
    await sam.agent.post(remindUrl(id, akash)).expect(404);
    await request(app).post(remindUrl(id, akash)).expect(401);
    await priya.agent.post(`${API}/groups/${id}/reminders/nobody`).expect(400);
    expect(await Notification.countDocuments()).toBe(0);
    // Friends can still pay each other back in an archived group.
    await Group.updateOne({ _id: id }, { isArchived: true });
    await priya.agent.post(remindUrl(id, akash)).expect(201);
  });

  test('not while their payment waits for my answer', async () => {
    const { akash, priya, id } = await trip();
    await akash.agent
      .post(`${API}/groups/${id}/settlements`)
      .send({ to: priya.id, amountPaise: 30000, method: 'upi' })
      .expect(201);
    const res = await priya.agent.post(remindUrl(id, akash)).expect(409);
    expect(res.body.error.code).toBe('SAYS_PAID');
    expect((await priya.agent.get(remindUrl(id, akash))).body.data.saysPaid).toBe(true);
  });

  test('between two people there is no group name', async () => {
    const { akash, priya } = await trip();
    const direct = (await akash.agent.post(`${API}/direct/${priya.id}`).expect(200)).body.data;
    await spend(akash, direct.id, 20000, [akash, priya]);
    await Notification.deleteMany({});
    await akash.agent.post(remindUrl(direct.id, priya)).expect(201);
    expect((await Notification.findOne().lean()).message).toBe('Akash is waiting for ₹100');
  });
});

describe('trip budget alerts', () => {
  async function withBudget() {
    const [akash, priya] = await Promise.all(['Akash', 'Priya'].map(signUp));
    const both = [akash, priya];
    const id = await makeGroup({ name: 'Goa Trip', type: 'trip', budgetPaise: 100000 }, both);
    const alerts = async () =>
      (await Notification.find({ type: 'budget_alert' }).sort({ _id: 1 }).lean()).map(
        (n) => n.message,
      );
    return { akash, priya, id, alerts, add: (paise) => spend(akash, id, paise, both) };
  }

  test('everyone hears once at 80% and once at 100%', async () => {
    const { alerts, add } = await withBudget();
    await add(79999);
    expect(await alerts()).toEqual([]);
    await add(1);
    const at80 = 'Goa Trip has used 80% of its budget. ₹200 left';
    expect(await alerts()).toEqual([at80, at80]);
    await add(5000);
    expect(await alerts()).toHaveLength(2);
    await add(20000);
    expect((await alerts()).slice(2)).toEqual(Array(2).fill('Goa Trip is ₹50 over budget'));
    await add(5000);
    expect(await alerts()).toHaveLength(4);
  });

  test('one big expense gives one alert, also after an edit and a delete', async () => {
    const { akash, id, alerts, add } = await withBudget();
    const e = await add(50000);
    const url = `${API}/groups/${id}/expenses/${e.id}`;
    await akash.agent.patch(url).send({ version: 1, amountPaise: 100000 }).expect(200);
    expect(await alerts()).toEqual(Array(2).fill('Goa Trip has used all of its budget'));
    await akash.agent.patch(url).send({ version: 2, amountPaise: 85000 }).expect(200);
    await akash.agent.delete(url).expect(200);
    expect(await alerts()).toHaveLength(2);
  });

  test('a new budget starts again', async () => {
    const { akash, id, alerts, add } = await withBudget();
    await add(80000);
    await akash.agent.patch(`${API}/groups/${id}`).send({ budgetPaise: 200000 }).expect(200);
    await add(70000);
    expect(await alerts()).toHaveLength(2);
    await add(10000);
    expect((await alerts())[3]).toBe('Goa Trip has used 80% of its budget. ₹400 left');
    // Making it smaller can use it up, without any new expense.
    await akash.agent.patch(`${API}/groups/${id}`).send({ budgetPaise: 150000 }).expect(200);
    expect((await alerts()).slice(4)).toEqual(Array(2).fill('Goa Trip is ₹100 over budget'));
  });
});

describe('the Monday email', () => {
  const daysAgo = (n) => new Date(Date.now() - n * 24 * 60 * 60 * 1000);
  // Straight to the database: the app never changes when something was added.
  const makeOld = (filter = {}) =>
    Expense.collection.updateMany(filter, { $set: { createdAt: daysAgo(4) } });
  const dues = async () =>
    (await findDues()).map((d) => [d.user.name, d.totalPaise, d.items.map((i) => i.to)]);
  const run = (secret = env.jobSecret) =>
    request(app).post(`${API}/jobs/send-reminders`).set('x-job-secret', secret);

  test('only for what is open more than 3 days', async () => {
    const { akash, priya, rohit, id } = await trip();
    expect(await dues()).toEqual([]);
    await makeOld();
    await spend(priya, id, 30000, [akash, priya, rohit]); // new: counts in the amount
    expect((await dues()).sort()).toEqual([
      ['Akash', 40000, ['Priya']],
      ['Rohit', 40000, ['Priya']],
    ]);
  });

  test('leaves out people who switched it off, waiting payments and archived groups', async () => {
    const { akash, priya, rohit, id } = await trip();
    await makeOld();
    const set = (emailReminders) => rohit.agent.patch(`${API}/users/me`).send({ emailReminders });
    await set('nonsense').expect(400);
    expect((await set(false).expect(200)).body.data.user.emailReminders).toBe(false);
    expect(await dues()).toEqual([['Akash', 30000, ['Priya']]]);
    await akash.agent
      .post(`${API}/groups/${id}/settlements`)
      .send({ to: priya.id, amountPaise: 10000, method: 'cash' })
      .expect(201);
    expect(await dues()).toEqual([]);
    await set(true).expect(200);
    expect(await dues()).toHaveLength(1);
    await Group.updateOne({ _id: id }, { isArchived: true });
    expect(await dues()).toEqual([]);
  });

  test('one email per person per week, and only with the secret', async () => {
    const { akash, priya } = await trip();
    const flat = await makeGroup({ name: 'Flat', type: 'flat' }, [priya, akash]);
    await spend(priya, flat, 10000, [akash, priya]);
    await makeOld();
    expect((await dues()).find((d) => d[0] === 'Akash').slice(1)).toEqual([
      35000,
      ['Priya', 'Priya'],
    ]);
    await run('wrong').expect(401);
    expect((await run().expect(200)).body.data).toEqual({ sent: 2, skipped: 0, failed: 0 });
    expect((await run().expect(200)).body.data).toEqual({ sent: 0, skipped: 2, failed: 0 });
  });

  test('days and weeks follow the clock in India', () => {
    expect(indiaDay(new Date('2026-12-20T18:29:00Z'))).toBe('2026-12-20');
    expect(indiaWeek(new Date('2026-12-20T18:29:00Z'))).toBe('2026-12-14'); // Sunday 23:59
    expect(indiaWeek(new Date('2026-12-20T18:30:00Z'))).toBe('2026-12-21'); // Monday 00:00
    expect(indiaWeek(new Date('2026-12-27T10:00:00Z'))).toBe('2026-12-21');
  });
});
