import request from 'supertest';
import { createApp } from '../../app.js';
import { startTestDb, stopTestDb, clearTestDb } from '../../test/db.js';
import { Group } from '../groups/group.model.js';
import { Notification } from '../notifications/notification.model.js';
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

/** The first person makes the group, the others join with the link. */
async function makeGroup(name, type, [owner, ...others]) {
  const { id } = (await owner.agent.post(`${API}/groups`).send({ name, type }).expect(201)).body
    .data;
  const link = await owner.agent.get(`${API}/groups/${id}/invite-link`);
  for (const u of others) {
    await u.agent.post(`${API}/invites/${link.body.data.token}/join`).expect(200);
  }
  return id;
}

async function add(user, groupId, description, amountPaise, payer, users, over = {}) {
  const body = {
    description,
    amountPaise,
    paidBy: payer.id,
    splitType: 'equal',
    splits: users.map((u) => ({ user: u.id })),
    ...over,
  };
  const res = await user.agent.post(`${API}/groups/${groupId}/expenses`).send(body).expect(201);
  return res.body.data;
}

const read = async (user, path) => (await user.agent.get(`${API}${path}`).expect(200)).body;
const friendsOf = async (user) => (await read(user, '/users/me/friends')).data;
const direct = (user, friend) => user.agent.post(`${API}/direct/${friend.id}`);

/** Akash shares Goa Trip with Priya and Rohit, and Flat 302 with Priya. Sam knows nobody. */
async function people() {
  const [akash, priya, rohit, sam] = await Promise.all(
    ['Akash', 'Priya', 'Rohit', 'Sam'].map(signUp),
  );
  const trip = await makeGroup('Goa Trip', 'trip', [akash, priya, rohit]);
  const flat = await makeGroup('Flat 302', 'flat', [priya, akash]);
  return { akash, priya, rohit, sam, trip, flat };
}

describe('friends', () => {
  test('adds up what is open between us in every group', async () => {
    const { akash, priya, rohit, sam, trip, flat } = await people();
    await add(akash, trip, 'Hotel', 90000, akash, [akash, priya, rohit]); // each owes me 300
    await add(priya, flat, 'Rent', 100000, priya, [akash, priya]); // I owe Priya 500

    const mine = await friendsOf(akash);
    expect(mine.map((f) => [f.name, f.balancePaise])).toEqual([
      ['Rohit', 30000],
      ['Priya', -20000],
    ]);
    expect(mine[1].groups.map((g) => [g.name, g.balancePaise])).toEqual([
      ['Flat 302', -50000],
      ['Goa Trip', 30000],
    ]);
    expect(JSON.stringify(mine)).not.toMatch(/@example|upiId|passwordHash/);

    // Seen from the other side it is the same amount, the other way round.
    const hers = await friendsOf(priya);
    expect(hers.find((f) => f.id === akash.id).balancePaise).toBe(20000);
    expect(await friendsOf(sam)).toEqual([]);
  });

  test('matches "Who pays whom", and adds up to my own total', async () => {
    const { akash, priya, rohit, trip } = await people();
    await add(akash, trip, 'Hotel', 100000, akash, [akash, priya, rohit]);
    await add(priya, trip, 'Dinner', 70001, priya, [akash, priya, rohit]);
    const { transfers, balances } = (await read(akash, `/groups/${trip}/balances/simplified`)).data;
    for (const me of [akash, priya, rohit]) {
      const friends = await friendsOf(me);
      expect(friends.reduce((sum, f) => sum + f.balancePaise, 0)).toBe(balances[me.id] ?? 0);
    }
    const mine = await friendsOf(akash);
    for (const t of transfers.filter((x) => x.to === akash.id)) {
      expect(mine.find((f) => f.id === t.from).balancePaise).toBe(t.amountPaise);
    }
  });
});

describe('expenses between two people', () => {
  test('one hidden group for the pair, whoever asks first', async () => {
    const { akash, priya } = await people();
    const both = await Promise.all([direct(akash, priya), direct(priya, akash)]);
    expect(both.map((r) => r.status)).toEqual([200, 200]);
    expect(both[0].body.data.id).toBe(both[1].body.data.id);
    expect(both.map((r) => r.body.data.name)).toEqual(['You and Priya', 'You and Akash']);
    expect(await Group.countDocuments({ type: 'direct' })).toBe(1);

    const names = (await read(akash, '/groups')).data.map((g) => g.name);
    expect(names.sort()).toEqual(['Flat 302', 'Goa Trip']);
    // Empty so far, so it is not listed as something between us.
    const [friend] = (await friendsOf(akash)).filter((f) => f.id === priya.id);
    expect(friend.groups).toHaveLength(2);
  });

  test('counts in the totals and tells the friend', async () => {
    const { akash, priya } = await people();
    const { id } = (await direct(akash, priya)).body.data;
    await Notification.deleteMany({});
    await add(akash, id, 'Movie tickets', 60000, akash, [akash, priya]);

    const friend = (await friendsOf(akash)).find((f) => f.id === priya.id);
    expect(friend.balancePaise).toBe(30000);
    expect(friend.groups.find((g) => g.type === 'direct')).toMatchObject({
      name: 'Just you two',
      balancePaise: 30000,
    });
    expect((await read(akash, '/users/me/summary')).data.youAreOwedPaise).toBe(30000);
    const [note] = await Notification.find().lean();
    expect(note.message).toBe('Akash added Movie tickets (₹600) with you');
  });

  test('only with someone I share a group with, and never a third person', async () => {
    const { akash, priya, rohit, sam } = await people();
    await direct(akash, sam).expect(404);
    await direct(akash, akash).expect(400);
    await akash.agent.post(`${API}/direct/nonsense`).expect(400);
    await request(app).post(`${API}/direct/${priya.id}`).expect(401);
    const { id } = (await direct(akash, priya)).body.data;
    await rohit.agent.get(`${API}/groups/${id}`).expect(404);
    await akash.agent.post(`${API}/groups/${id}/invite-link`).expect(403);
  });
});

describe('recent expenses', () => {
  test('newest first, from all my groups and nobody else’s', async () => {
    const { akash, priya, rohit, sam, trip, flat } = await people();
    const { id } = (await direct(akash, priya)).body.data;
    const on = (date) => ({ date });
    await add(akash, trip, 'Hotel', 90000, akash, [akash, priya], on('2026-12-01T06:30:00Z'));
    await add(priya, flat, 'Rent', 80000, priya, [akash, priya], on('2026-12-03T06:30:00Z'));
    await add(akash, id, 'Movie', 60000, akash, [akash, priya], on('2026-12-02T06:30:00Z'));
    const gone = await add(rohit, trip, 'Mistake', 100, rohit, [rohit]);
    await rohit.agent.delete(`${API}/groups/${trip}/expenses/${gone.id}`).expect(200);

    const { data, meta } = await read(akash, '/expenses?limit=2');
    expect(data.map((e) => [e.description, e.group.name])).toEqual([
      ['Rent', 'Flat 302'],
      ['Movie', 'You and Priya'],
    ]);
    expect(meta).toMatchObject({ total: 3, totalPages: 2 });
    expect((await read(rohit, '/expenses')).data.map((e) => e.description)).toEqual(['Hotel']);
    expect((await read(sam, '/expenses')).data).toEqual([]);
    await request(app).get(`${API}/expenses`).expect(401);
  });
});

describe('activity', () => {
  test('tells what happened in all my groups, newest first', async () => {
    const { akash, priya, rohit, sam, trip, flat } = await people();
    const e = await add(akash, trip, 'Dinner', 60000, akash, [akash, priya]);
    const url = `${API}/groups/${trip}/expenses/${e.id}`;
    const edited = await akash.agent.patch(url).send({ version: 1, amountPaise: 80000 });
    expect(edited.status).toBe(200);
    await akash.agent.patch(url).send({ version: 2, description: 'Big dinner' }).expect(200);
    await akash.agent.delete(url).expect(200);

    const { data, meta } = await read(priya, '/activity?kind=expenses');
    expect(data.map((a) => [a.action, a.oldAmountPaise, a.amountPaise])).toEqual([
      ['expense_deleted', undefined, 80000],
      ['expense_edited', undefined, undefined],
      ['expense_edited', 60000, 80000],
      ['expense_created', undefined, 60000],
    ]);
    expect(data[0]).toMatchObject({
      actor: { id: akash.id, name: 'Akash' },
      group: { id: trip, name: 'Goa Trip' },
      expense: { id: e.id, description: 'Big dinner' },
    });
    expect(meta.total).toBe(4);
    expect(JSON.stringify(data)).not.toMatch(/@example/);

    const persons = (await read(akash, '/activity?kind=people')).data;
    expect(persons.map((a) => a.action).sort()).toEqual([
      'group_created',
      'group_created',
      'member_joined',
      'member_joined',
      'member_joined',
    ]);
    expect((await read(akash, '/activity')).meta.total).toBe(9);
    const next = await read(akash, '/activity?limit=5&page=2');
    expect(next.data).toHaveLength(4);

    // Rohit is not in the flat, Sam is in nothing.
    const rohits = (await read(rohit, '/activity')).data;
    expect(rohits.some((a) => a.group.id === flat)).toBe(false);
    expect((await read(sam, '/activity')).data).toEqual([]);
    expect((await read(rohit, `/groups/${trip}/activity`)).data).toHaveLength(7);
    await rohit.agent.get(`${API}/groups/${flat}/activity`).expect(404);
    await akash.agent.get(`${API}/activity?kind=nonsense`).expect(400);
  });
});
