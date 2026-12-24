import request from 'supertest';
import { createApp } from '../../app.js';
import { startTestDb, stopTestDb, clearTestDb } from '../../test/db.js';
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

async function makeGroup(name, type, [owner, ...others]) {
  const { id } = (await owner.agent.post(`${API}/groups`).send({ name, type }).expect(201)).body
    .data;
  const link = await owner.agent.get(`${API}/groups/${id}/invite-link`);
  for (const u of others) {
    await u.agent.post(`${API}/invites/${link.body.data.token}/join`).expect(200);
  }
  return id;
}

async function add(groupId, payer, users, description, category, amountPaise, date) {
  const res = await payer.agent
    .post(`${API}/groups/${groupId}/expenses`)
    .send({
      description,
      category,
      amountPaise,
      date,
      paidBy: payer.id,
      splitType: 'equal',
      splits: users.map((u) => ({ user: u.id })),
    })
    .expect(201);
  return res.body.data;
}

const read = async (user, path) => (await user.agent.get(`${API}${path}`).expect(200)).body.data;
const mine = (user, month) => read(user, `/users/me/insights?month=${month}`);
const noon = (day) => `${day}T06:30:00.000Z`; // 12:00 in India
const total = (list) => list.reduce((a, b) => a + (b.amountPaise ?? b), 0);

async function world() {
  const [akash, priya, sam] = await Promise.all(['Akash', 'Priya', 'Sam'].map(signUp));
  const trip = await makeGroup('Goa Trip', 'trip', [akash, priya]);
  const flat = await makeGroup('Flat 302', 'flat', [priya, akash]);
  return { akash, priya, sam, trip, flat };
}

describe('my month', () => {
  test('counts my share, not what I paid, in every group', async () => {
    const { akash, priya, sam, trip, flat } = await world();
    const both = [akash, priya];
    await add(trip, akash, both, 'Hotel', 'stay', 90001, noon('2026-12-02')); // spare paisa: me
    await add(flat, priya, both, 'Rent', 'rent', 200000, noon('2026-12-01'));
    await add(flat, priya, both, 'Dinner', 'food', 60000, noon('2026-12-02'));
    await add(flat, akash, [priya], 'Her gift', 'shopping', 50000, noon('2026-12-05'));
    await add(trip, akash, both, 'Cab', 'travel', 10000, noon('2026-11-30'));

    const dec = await mine(akash, '2026-12');
    expect(dec.totalPaise).toBe(175001);
    expect(dec.byCategory).toEqual([
      { category: 'rent', amountPaise: 100000 },
      { category: 'stay', amountPaise: 45001 },
      { category: 'food', amountPaise: 30000 },
    ]);
    expect(dec.byGroup.map((g) => [g.name, g.amountPaise])).toEqual([
      ['Flat 302', 130000],
      ['Goa Trip', 45001],
    ]);
    expect(dec.daily).toHaveLength(31);
    expect(dec.daily.slice(0, 5)).toEqual([100000, 75001, 0, 0, 0]);
    expect(dec.lastDaily).toHaveLength(30);
    expect(dec.lastDaily[29]).toBe(5000);
    expect([dec.byCategory, dec.byGroup, dec.daily].map(total)).toEqual(Array(3).fill(175001));

    // Both shares together are the whole expenses.
    expect((await mine(priya, '2026-12')).totalPaise).toBe(400001 - 175001);
    expect(await mine(sam, '2026-12')).toMatchObject({ totalPaise: 0, byCategory: [] });
  });

  test('months and days follow the clock in India', async () => {
    const { akash, trip } = await world();
    await add(trip, akash, [akash], 'Late chai', 'food', 100, '2025-11-30T18:29:00Z'); // 23:59
    await add(trip, akash, [akash], 'Early chai', 'food', 200, '2025-11-30T18:30:00Z'); // 00:00
    await add(trip, akash, [akash], 'New year', 'food', 400, '2025-12-31T18:30:00Z');

    const dec = await mine(akash, '2025-12');
    expect([dec.totalPaise, dec.daily[0], dec.lastDaily[29]]).toEqual([200, 200, 100]);
    const jan = await mine(akash, '2026-01');
    expect([jan.totalPaise, jan.daily[0], total(jan.lastDaily)]).toEqual([400, 400, 200]);
  });

  test('leaves out deleted expenses and payments between friends', async () => {
    const { akash, priya, trip } = await world();
    const both = [akash, priya];
    await add(trip, akash, both, 'Hotel', 'stay', 100000, noon('2026-12-02'));
    const gone = await add(trip, akash, both, 'Boat', 'travel', 40000, noon('2026-12-03'));
    await akash.agent.delete(`${API}/groups/${trip}/expenses/${gone.id}`).expect(200);
    const paid = await priya.agent
      .post(`${API}/groups/${trip}/settlements`)
      .send({ to: akash.id, amountPaise: 50000, method: 'cash' })
      .expect(201);
    await akash.agent
      .post(`${API}/groups/${trip}/settlements/${paid.body.data.id}/confirm`)
      .expect(200);
    expect((await mine(akash, '2026-12')).totalPaise).toBe(50000);
    expect((await mine(priya, '2026-12')).totalPaise).toBe(50000);
  });

  test('lists the expenses behind a category, newest first', async () => {
    const { akash, priya, trip, flat } = await world();
    const both = [akash, priya];
    await add(trip, akash, both, 'Lunch', 'food', 30000, noon('2026-12-02'));
    await add(flat, priya, both, 'Dinner', 'food', 50000, noon('2026-12-09'));
    await add(flat, priya, [priya], 'Only Priya', 'food', 70000, noon('2026-12-10'));
    await add(flat, priya, both, 'Old dinner', 'food', 90000, noon('2026-11-09'));
    await add(flat, priya, both, 'Rent', 'rent', 90000, noon('2026-12-09'));

    const list = await read(akash, '/users/me/insights/expenses?month=2026-12&category=food');
    expect(list.map((e) => [e.description, e.myPaise, e.group.name])).toEqual([
      ['Dinner', 25000, 'Flat 302'],
      ['Lunch', 15000, 'Goa Trip'],
    ]);
  });

  test('needs a login, a real month and a known category', async () => {
    await request(app).get(`${API}/users/me/insights?month=2026-12`).expect(401);
    const { akash } = await world();
    for (const path of [
      'insights',
      'insights?month=2026-13',
      'insights?month=2026-12&month=2026-11',
      'insights?month[$gt]=2026-01',
      'insights/expenses?month=2026-12',
      'insights/expenses?month=2026-12&category=gold',
    ]) {
      const res = await akash.agent.get(`${API}/users/me/${path}`);
      expect([path, res.status]).toEqual([path, 400]);
    }
  });
});

describe('a group', () => {
  test('says what was spent, on what, when, and who paid', async () => {
    const { akash, priya, sam, trip, flat } = await world();
    const both = [akash, priya];
    await add(trip, priya, both, 'Scooter', 'travel', 20000, noon('2026-12-04'));
    await add(trip, akash, both, 'Hotel', 'stay', 90000, noon('2026-12-02'));
    await add(trip, akash, [priya], 'Her gift', 'shopping', 5000, noon('2026-12-04'));
    await add(flat, akash, both, 'Rent', 'rent', 999900, noon('2026-12-01'));

    const seen = await read(akash, `/groups/${trip}/insights`);
    expect(seen).toMatchObject({ totalPaise: 115000, mySharePaise: 55000 });
    expect(seen.byMember.map((m) => [m.user.name, m.paidPaise])).toEqual([
      ['Akash', 95000],
      ['Priya', 20000],
    ]);
    expect(seen.byCategory.map((c) => c.category)).toEqual(['stay', 'travel', 'shopping']);
    expect(seen.daily).toEqual([
      { date: '2026-12-02', amountPaise: 90000 },
      { date: '2026-12-04', amountPaise: 25000 },
    ]);
    expect(JSON.stringify(seen)).not.toMatch(/@example|upiId|passwordHash/);
    expect((await read(priya, `/groups/${trip}/insights`)).mySharePaise).toBe(60000);

    await sam.agent.get(`${API}/groups/${trip}/insights`).expect(404);
  });

  test('is empty before the first expense, and lists everyone', async () => {
    const { akash, trip } = await world();
    const seen = await read(akash, `/groups/${trip}/insights`);
    expect(seen).toMatchObject({ totalPaise: 0, mySharePaise: 0, byCategory: [], daily: [] });
    expect(seen.byMember.map((m) => m.paidPaise)).toEqual([0, 0]);
  });
});
