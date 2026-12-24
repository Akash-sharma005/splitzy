import request from 'supertest';
import { createApp } from '../../app.js';
import { setIO } from '../../socket/emit.js';
import { startTestDb, stopTestDb, clearTestDb } from '../../test/db.js';
import { ActivityLog } from '../activity/activityLog.model.js';
import { Group } from '../groups/group.model.js';
import { Notification } from '../notifications/notification.model.js';
import { Settlement } from './settlement.model.js';
import { signUpWith } from '../../test/signup.js';

const app = createApp();
const API = '/api/v1';

beforeAll(startTestDb);
afterEach(async () => {
  setIO(null);
  await clearTestDb();
});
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

const read = async (user, path) => (await user.agent.get(`${API}${path}`).expect(200)).body.data;
const addExpense = (payer, groupId, amountPaise, users) =>
  payer.agent
    .post(`${API}/groups/${groupId}/expenses`)
    .send({
      description: 'Hotel',
      amountPaise,
      paidBy: payer.id,
      splitType: 'equal',
      splits: users.map((u) => ({ user: u.id })),
    })
    .expect(201);

/** In Goa Trip, Akash and Rohit each owe Priya ₹300. Sam is not in the group. */
async function trip() {
  const [akash, priya, rohit, sam] = await Promise.all(
    ['Akash', 'Priya', 'Rohit', 'Sam'].map(signUp),
  );
  const made = await akash.agent.post(`${API}/groups`).send({ name: 'Goa Trip', type: 'trip' });
  const { id } = made.body.data;
  const link = await read(akash, `/groups/${id}/invite-link`);
  for (const u of [priya, rohit]) {
    await u.agent.post(`${API}/invites/${link.token}/join`).expect(200);
  }
  await addExpense(priya, id, 90000, [akash, priya, rohit]);
  await priya.agent.patch(`${API}/users/me`).send({ upiId: 'priya@okaxis' }).expect(200);
  await Notification.deleteMany({});
  const url = `${API}/groups/${id}/settlements`;
  const pay = (from, to, amountPaise, over) =>
    from.agent.post(url).send({ to: to.id, amountPaise, method: 'upi', ...over });
  const nets = async () => {
    const list = await read(akash, `/groups/${id}/balances`);
    expect(list.reduce((sum, b) => sum + b.netPaise, 0)).toBe(0);
    return [akash, priya, rohit].map((u) => list.find((b) => b.userId === u.id).netPaise);
  };
  return { akash, priya, rohit, sam, id, url, pay, nets };
}

const paid = async (request_) => (await request_.expect(201)).body.data;

describe('paying a friend', () => {
  test('pay info: what I owe, and where to pay', async () => {
    const { akash, priya, rohit, id, url } = await trip();
    const info = await read(akash, `/groups/${id}/settlements/pay-info?to=${priya.id}`);
    expect(info).toMatchObject({
      to: { id: priya.id, name: 'Priya' },
      group: { id, name: 'Goa Trip', type: 'trip' },
      amountPaise: 30000,
      upiId: 'priya@okaxis',
    });
    // Rohit and I owe each other nothing, and Rohit has no UPI ID.
    const none = await read(akash, `/groups/${id}/settlements/pay-info?to=${rohit.id}`);
    expect(none).toMatchObject({ amountPaise: 0, upiId: null });
    await akash.agent.get(`${url}/pay-info?to=${akash.id}`).expect(400);
    await akash.agent.get(`${url}/pay-info?to=nobody`).expect(400);
  });

  test('changes nothing until the other person says yes', async () => {
    const { akash, priya, id, url, pay, nets } = await trip();
    const s = await paid(pay(akash, priya, 30000));
    expect(s).toMatchObject({ status: 'pending', amountPaise: 30000, method: 'upi' });
    expect(await nets()).toEqual([-30000, 60000, -30000]);

    const [note] = await Notification.find().lean();
    expect(String(note.user)).toBe(priya.id);
    expect(note.message).toBe('Akash paid you ₹300 in Goa Trip. Did you get it?');
    expect((await read(priya, '/settlements/pending')).map((p) => p.id)).toEqual([s.id]);
    expect(await read(akash, '/settlements/pending')).toEqual([]);

    await priya.agent.post(`${url}/${s.id}/confirm`).expect(200);
    expect(await nets()).toEqual([0, 30000, -30000]);
    expect(await read(priya, '/settlements/pending')).toEqual([]);
    expect((await read(akash, '/users/me/summary')).youOwePaise).toBe(0);
    const friends = await read(akash, '/users/me/friends');
    expect(friends.find((f) => f.id === priya.id).balancePaise).toBe(0);
    const list = await read(akash, `/groups/${id}/settlements?status=confirmed`);
    expect(list.map((x) => [x.from.name, x.to.name, x.status])).toEqual([
      ['Akash', 'Priya', 'confirmed'],
    ]);
    const told = await Notification.findOne({ user: akash.id }).lean();
    expect(told).toMatchObject({
      type: 'settlement_confirmed',
      message: 'Priya got your ₹300 in Goa Trip',
      link: `/app/groups/${id}`,
    });
  });

  test('part of it is fine, more than I owe is not', async () => {
    const { akash, priya, rohit, url, pay, nets } = await trip();
    const tooMuch = await pay(akash, priya, 30001).expect(400);
    expect(tooMuch.body.error.details[0].message).toBe('You only owe ₹300.00');
    await pay(akash, rohit, 100).expect(400);
    await pay(priya, akash, 100).expect(400); // Priya is owed money, they don't owe any
    for (const bad of [0, -5, 10.5, 'lots', undefined]) await pay(akash, priya, bad).expect(400);
    await pay(akash, priya, 100, { method: 'cheque' }).expect(400);
    expect(await Settlement.countDocuments()).toBe(0);

    const s = await paid(pay(akash, priya, 10001, { method: 'cash' }));
    await priya.agent.post(`${url}/${s.id}/confirm`).expect(200);
    expect(await nets()).toEqual([-19999, 49999, -30000]);
    await paid(pay(akash, priya, 19999));
  });

  test('one payment waits at a time, even when tapped twice', async () => {
    const { akash, priya, pay } = await trip();
    const both = await Promise.all([pay(akash, priya, 10000), pay(akash, priya, 10000)]);
    expect(both.map((r) => r.status).sort()).toEqual([201, 409]);
    const again = await pay(akash, priya, 100).expect(409);
    expect(again.body.error.code).toBe('ALREADY_PENDING');
    expect(await Settlement.countDocuments()).toBe(1);
    expect(await ActivityLog.countDocuments({ action: 'settlement_requested' })).toBe(1);
    expect(await Notification.countDocuments()).toBe(1);
  });
});

describe('answering', () => {
  test('two taps confirm once', async () => {
    const { akash, priya, url, pay, nets } = await trip();
    const { id } = await paid(pay(akash, priya, 30000));
    const yes = () => priya.agent.post(`${url}/${id}/confirm`);
    const both = await Promise.all([yes(), yes()]);
    expect(both.map((r) => r.status).sort()).toEqual([200, 409]);
    expect(both.find((r) => r.status === 409).body.error.code).toBe('ALREADY_HANDLED');
    await priya.agent.post(`${url}/${id}/reject`).expect(409);
    await akash.agent.delete(`${url}/${id}`).expect(409);
    expect(await nets()).toEqual([0, 30000, -30000]);
    expect(await ActivityLog.countDocuments({ action: 'settlement_confirmed' })).toBe(1);
  });

  test('only the person who was paid can answer', async () => {
    const { akash, priya, rohit, sam, url, pay } = await trip();
    const { id } = await paid(pay(akash, priya, 30000));
    for (const u of [akash, rohit]) {
      await u.agent.post(`${url}/${id}/confirm`).expect(403);
      await u.agent.post(`${url}/${id}/reject`).expect(403);
    }
    await priya.agent.delete(`${url}/${id}`).expect(403);
    for (const path of ['', '/pay-info?to=' + priya.id])
      await sam.agent.get(url + path).expect(404);
    await sam.agent.post(`${url}/${id}/confirm`).expect(404);
    await request(app).post(`${url}/${id}/confirm`).expect(401);
    await pay(akash, sam, 100).expect(404);

    // Through another group of Priya's the payment does not exist.
    const other = await priya.agent.post(`${API}/groups`).send({ name: 'Flat', type: 'flat' });
    const wrong = `${API}/groups/${other.body.data.id}/settlements/${id}/confirm`;
    await priya.agent.post(wrong).expect(404);
    expect((await Settlement.findById(id)).status).toBe('pending');
  });

  test('not received: nothing changes and I can try again', async () => {
    const { akash, priya, id: groupId, url, pay, nets } = await trip();
    const { id } = await paid(pay(akash, priya, 30000));
    await priya.agent.post(`${url}/${id}/reject`).expect(200);
    expect(await nets()).toEqual([-30000, 60000, -30000]);
    const told = await Notification.findOne({ user: akash.id }).lean();
    expect(told).toMatchObject({
      type: 'settlement_rejected',
      message: 'Priya hasn’t got your ₹300 in Goa Trip yet',
      link: `/app/groups/${groupId}?pay=${groupId}.${priya.id}`,
    });
    await priya.agent.post(`${url}/${id}/confirm`).expect(409);
    await paid(pay(akash, priya, 30000));
  });

  test('I can take it back while it waits', async () => {
    const { akash, priya, url, pay, nets } = await trip();
    const { id } = await paid(pay(akash, priya, 30000));
    await akash.agent.delete(`${url}/${id}`).expect(200);
    expect(await read(priya, '/settlements/pending')).toEqual([]);
    await priya.agent.post(`${url}/${id}/confirm`).expect(404);
    expect(await nets()).toEqual([-30000, 60000, -30000]);
    await paid(pay(akash, priya, 30000));
  });
});

describe('around it', () => {
  test('the activity log keeps who, whom and how much', async () => {
    const { akash, priya, url, pay } = await trip();
    const first = await paid(pay(akash, priya, 5000));
    await akash.agent.delete(`${url}/${first.id}`).expect(200);
    const { id } = await paid(pay(akash, priya, 30000));
    await priya.agent.post(`${url}/${id}/confirm`).expect(200);

    const log = await read(akash, '/activity?kind=payments');
    expect(log.map((e) => [e.action, e.actor.name, e.person.name, e.amountPaise])).toEqual([
      ['settlement_confirmed', 'Priya', 'Akash', 30000],
      ['settlement_requested', 'Akash', 'Priya', 30000],
      ['settlement_cancelled', 'Akash', 'Priya', 5000],
      ['settlement_requested', 'Akash', 'Priya', 5000],
    ]);
    const expenses = await read(akash, '/activity?kind=expenses');
    expect(expenses).toHaveLength(1);
    expect(expenses[0].person).toBeUndefined();
  });

  test('the group hears about each step after it is saved', async () => {
    const { akash, priya, id: groupId, url, pay } = await trip();
    const heard = [];
    setIO({ to: (room) => ({ emit: (event) => heard.push([room, event]) }) });
    const { id } = await paid(pay(akash, priya, 30000));
    await akash.agent.delete(`${url}/${id}`).expect(200);
    await pay(akash, priya, 99999).expect(400); // refused: nobody hears
    expect(heard).toEqual([
      [`group:${groupId}`, 'settlement:requested'],
      [`user:${priya.id}`, 'notification:new'],
      [`group:${groupId}`, 'settlement:cancelled'],
    ]);
  });

  test('between two people, also when the expense is deleted after paying', async () => {
    const { akash, priya } = await trip();
    const direct = (await akash.agent.post(`${API}/direct/${priya.id}`).expect(200)).body.data;
    const expense = (await addExpense(priya, direct.id, 20000, [akash, priya])).body.data;
    const url = `${API}/groups/${direct.id}`;
    const s = await paid(
      akash.agent.post(`${url}/settlements`).send({ to: priya.id, amountPaise: 10000 }),
    );
    expect(s.group.name).toBe('You and Priya');
    const [ask] = await read(priya, '/settlements/pending');
    expect(ask.group.name).toBe('You and Akash');
    await priya.agent.post(`${url}/settlements/${s.id}/confirm`).expect(200);

    // Now Priya owes the money back, and it still shows between us.
    await priya.agent.delete(`${url}/expenses/${expense.id}`).expect(200);
    const friend = (await read(akash, '/users/me/friends')).find((f) => f.id === priya.id);
    expect(friend.groups.find((g) => g.type === 'direct').balancePaise).toBe(10000);
  });

  test('people can still settle up in an archived group', async () => {
    const { akash, priya, rohit, id, url, pay, nets } = await trip();
    await Group.updateOne({ _id: id }, { isArchived: true });
    const s = await paid(pay(akash, priya, 30000));
    await priya.agent.post(`${url}/${s.id}/confirm`).expect(200);
    expect(await nets()).toEqual([0, 30000, -30000]);
    await pay(rohit, priya, 30001).expect(400);
  });
});
