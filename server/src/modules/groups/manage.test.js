import request from 'supertest';
import { createApp } from '../../app.js';
import { setIO } from '../../socket/emit.js';
import { startTestDb, stopTestDb, clearTestDb } from '../../test/db.js';
import { Expense } from '../expenses/expense.model.js';
import { Notification } from '../notifications/notification.model.js';
import { Group } from './group.model.js';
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
const codeOf = async (sent, status = 409) => (await sent.expect(status)).body.error.code;

/** Akash is the admin of Goa Trip; Priya joined before Rohit. Nobody has spent anything. */
async function trip() {
  const [akash, priya, rohit] = await Promise.all(['Akash', 'Priya', 'Rohit'].map(signUp));
  const made = await akash.agent
    .post(`${API}/groups`)
    .send({ name: 'Goa Trip', type: 'trip', budgetPaise: 4000000 });
  const { id } = made.body.data;
  const { token } = await read(akash, `/groups/${id}/invite-link`);
  for (const u of [priya, rohit]) {
    await u.agent.post(`${API}/invites/${token}/join`).expect(200);
  }
  await Notification.deleteMany({});
  const url = `${API}/groups/${id}`;
  const spend = (payer, amountPaise, users) =>
    payer.agent.post(`${url}/expenses`).send({
      description: 'Hotel',
      amountPaise,
      paidBy: payer.id,
      splitType: 'equal',
      splits: users.map((u) => ({ user: u.id })),
    });
  const pay = async (from, to, amountPaise) =>
    (
      await from.agent
        .post(`${url}/settlements`)
        .send({ to: to.id, amountPaise, method: 'cash' })
        .expect(201)
    ).body.data;
  const news = async (user) =>
    (await Notification.find({ user: user.id }).sort({ _id: 1 }).lean()).map((n) => n.message);
  const people = async (user) =>
    (await read(user, `/groups/${id}`)).members.map((m) => [m.name, m.role]);
  return { akash, priya, rohit, id, url, token, spend, pay, news, people };
}

describe('name and budget', () => {
  test('an admin changes them, and the activity says what changed', async () => {
    const { akash, priya, id, url } = await trip();
    const res = await akash.agent
      .patch(url)
      .send({ name: '  Goa 2027 ', budgetPaise: 5000000 })
      .expect(200);
    expect(res.body.data).toMatchObject({ name: 'Goa 2027', budgetPaise: 5000000 });
    expect((await read(priya, `/groups/${id}`)).name).toBe('Goa 2027');

    const cleared = await akash.agent.patch(url).send({ budgetPaise: null }).expect(200);
    expect(cleared.body.data).toMatchObject({ name: 'Goa 2027', budgetPaise: null });

    await akash.agent.patch(url).send({ name: 'Goa 2027' }).expect(200); // nothing new: no entry
    const entries = (await read(priya, '/activity')).filter((e) => e.action === 'group_updated');
    expect(entries.map((e) => e.changed)).toEqual([['budgetPaise'], ['name', 'budgetPaise']]);
  });

  test('not a member, not blank, and no budget on a flat', async () => {
    const { akash, priya, url } = await trip();
    expect(await codeOf(priya.agent.patch(url).send({ name: 'Mine' }), 403)).toBe('FORBIDDEN');
    await akash.agent.patch(url).send({ name: '  ' }).expect(400);
    await akash.agent.patch(url).send({ budgetPaise: 10.5 }).expect(400);
    const flat = (await akash.agent.post(`${API}/groups`).send({ name: 'Flat', type: 'flat' })).body
      .data;
    await akash.agent.patch(`${API}/groups/${flat.id}`).send({ budgetPaise: 100 }).expect(400);
  });
});

describe('leaving', () => {
  test('only at ₹0, and with no payment waiting', async () => {
    const { akash, priya, rohit, id, url, spend, pay, news } = await trip();
    await spend(priya, 60000, [akash, priya]).expect(201);
    const leave = (user) => user.agent.post(`${url}/leave`);
    expect(await codeOf(leave(akash))).toBe('BALANCE_NOT_ZERO');
    expect(await codeOf(leave(priya))).toBe('BALANCE_NOT_ZERO');

    await Notification.deleteMany({});
    await leave(rohit).expect(200); // was not part of it
    await rohit.agent.get(url).expect(404);
    expect(await read(rohit, '/groups')).toEqual([]);
    expect(await news(akash)).toEqual(['Rohit left Goa Trip']);

    const s = await pay(akash, priya, 30000);
    await priya.agent.post(`${url}/settlements/${s.id}/confirm`).expect(200);
    await leave(priya).expect(200);
    // Old expenses keep their names, and the money still adds up to zero.
    const [expense] = await read(akash, `/groups/${id}/expenses`);
    expect(expense.paidBy.name).toBe('Priya');
    const nets = await read(akash, `/groups/${id}/balances`);
    expect(nets.every((b) => b.netPaise === 0)).toBe(true);
  });

  test('waits while my payment has no answer', async () => {
    const { akash, priya, url, spend, pay } = await trip();
    await spend(priya, 60000, [akash, priya]).expect(201);
    const s = await pay(akash, priya, 30000);
    // The expense is gone, so everyone is at ₹0, but saying yes would change that.
    const [expense] = await Expense.find().lean();
    await priya.agent.delete(`${url}/expenses/${expense._id}`).expect(200);
    for (const u of [akash, priya]) {
      expect(await codeOf(u.agent.post(`${url}/leave`))).toBe('PAYMENT_PENDING');
    }
    expect(await codeOf(akash.agent.delete(url))).toBe('PAYMENT_PENDING');
    await priya.agent.post(`${url}/settlements/${s.id}/reject`).expect(200);
    await priya.agent.post(`${url}/leave`).expect(200);
  });

  test('when the only admin leaves, the longest member takes over', async () => {
    const { akash, priya, rohit, url, news, people } = await trip();
    await akash.agent.post(`${url}/leave`).expect(200);
    expect(await people(priya)).toEqual([
      ['Priya', 'admin'],
      ['Rohit', 'member'],
    ]);
    expect(await news(priya)).toEqual(['Akash left Goa Trip. You’re the admin now']);
    expect(await news(rohit)).toEqual(['Akash left Goa Trip']);
    await rohit.agent.post(`${url}/leave`).expect(200);
    expect(await codeOf(priya.agent.post(`${url}/leave`))).toBe('LAST_MEMBER');
  });

  test('two admins leaving at the same moment still leave an admin', async () => {
    const { akash, priya, rohit, url, people } = await trip();
    await akash.agent.patch(`${url}/members/${priya.id}`).send({ role: 'admin' }).expect(200);
    await Promise.all([akash, priya].map((u) => u.agent.post(`${url}/leave`).expect(200)));
    expect(await people(rohit)).toEqual([['Rohit', 'admin']]);
  });

  test('not from a group for two people', async () => {
    const { akash, priya } = await trip();
    const direct = (await akash.agent.post(`${API}/direct/${priya.id}`).expect(200)).body.data;
    await akash.agent.post(`${API}/groups/${direct.id}/leave`).expect(400);
  });
});

describe('members', () => {
  test('an admin can make another admin, and undo it', async () => {
    const { akash, priya, url, news, people } = await trip();
    const role = (user, who, to) => user.agent.patch(`${url}/members/${who.id}`).send({ role: to });
    await role(priya, priya, 'admin').expect(403);
    await role(akash, priya, 'admin').expect(200);
    expect((await people(akash))[1]).toEqual(['Priya', 'admin']);
    await role(priya, akash, 'member').expect(200);
    expect(await codeOf(role(priya, priya, 'member'))).toBe('LAST_ADMIN');
    expect(await news(priya)).toEqual(['Akash made you an admin of Goa Trip']);
    const [entry] = await read(akash, '/activity');
    expect(entry).toMatchObject({
      action: 'member_role_changed',
      role: 'member',
      person: { id: akash.id },
    });
  });

  test('an admin can remove someone who is settled up', async () => {
    const { akash, priya, rohit, url, token, spend, news, people } = await trip();
    const remove = (user, who) => user.agent.delete(`${url}/members/${who.id}`);
    await spend(priya, 60000, [akash, priya]).expect(201);
    await remove(priya, rohit).expect(403);
    await remove(akash, akash).expect(400);
    expect(await codeOf(remove(akash, priya))).toBe('BALANCE_NOT_ZERO');
    await remove(akash, rohit).expect(200);
    await remove(akash, rohit).expect(404);
    await rohit.agent.get(url).expect(404);
    expect(await news(rohit)).toEqual(['Akash removed you from Goa Trip']);
    expect(await people(akash)).toHaveLength(2);
    await rohit.agent.post(`${API}/invites/${token}/join`).expect(200); // the link still works
  });
});

describe('archive', () => {
  test('no new expenses, people or names; bringing it back opens it again', async () => {
    const { akash, priya, id, url, token, spend, news } = await trip();
    await priya.agent.post(`${url}/archive`).expect(403);
    const res = await akash.agent.post(`${url}/archive`).expect(200);
    expect(res.body.data.isArchived).toBe(true);
    await akash.agent.post(`${url}/archive`).expect(200); // twice changes nothing
    expect(await news(priya)).toEqual(['Akash archived Goa Trip']);

    expect(await codeOf(spend(priya, 100, [priya]))).toBe('GROUP_ARCHIVED');
    expect(await codeOf(akash.agent.patch(url).send({ name: 'New' }))).toBe('GROUP_ARCHIVED');
    await request(app).get(`${API}/invites/${token}`).expect(404);
    expect((await read(priya, '/groups'))[0]).toMatchObject({ id, isArchived: true });

    await akash.agent.post(`${url}/unarchive`).expect(200);
    await spend(priya, 100, [priya]).expect(201);
    await request(app).get(`${API}/invites/${token}`).expect(200);
  });
});

describe('delete', () => {
  test('only when everyone is at ₹0; it goes for everyone but nothing is erased', async () => {
    const { akash, priya, rohit, id, url, token, spend, pay, news } = await trip();
    await spend(priya, 60000, [rohit, priya]).expect(201);
    await priya.agent.delete(url).expect(403);
    expect(await codeOf(akash.agent.delete(url))).toBe('BALANCE_NOT_ZERO'); // not even their own
    const s = await pay(rohit, priya, 30000);
    await priya.agent.post(`${url}/settlements/${s.id}/confirm`).expect(200);
    await Notification.deleteMany({});

    await akash.agent.delete(url).expect(200);
    for (const u of [akash, priya, rohit]) {
      await u.agent.get(url).expect(404);
      expect(await read(u, '/groups')).toEqual([]);
      expect(await read(u, '/activity')).toEqual([]);
    }
    await priya.agent.post(`${API}/invites/${token}/join`).expect(404);
    expect(await news(priya)).toEqual(['Akash deleted Goa Trip']);
    expect(await Group.countDocuments({ _id: id })).toBe(1);
    expect(await Expense.countDocuments({ group: id })).toBe(1);
  });

  test('open pages hear about it, then stop listening', async () => {
    const { akash, id, url } = await trip();
    const heard = [];
    setIO({
      to: (room) => ({ emit: (event) => heard.push([room, event]) }),
      in: () => ({ socketsLeave: (room) => heard.push(['leave', room]) }),
    });
    await akash.agent.delete(url).expect(200);
    expect(heard[0]).toEqual([`group:${id}`, 'group:updated']);
    expect(heard.filter(([a]) => a === 'leave')).toHaveLength(3);
  });
});
