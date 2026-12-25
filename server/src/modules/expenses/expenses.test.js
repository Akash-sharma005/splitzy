import request from 'supertest';
import { createApp } from '../../app.js';
import { startTestDb, stopTestDb, clearTestDb } from '../../test/db.js';
import { ActivityLog } from '../activity/activityLog.model.js';
import { Group } from '../groups/group.model.js';
import { Notification } from '../notifications/notification.model.js';
import { Settlement } from '../settlements/settlement.model.js';
import { Expense } from './expense.model.js';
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

/** Akash (admin), Priya, Rohit and Meera in one trip. */
async function goaTrip() {
  const [akash, priya, rohit, meera] = await Promise.all(
    ['Akash', 'Priya', 'Rohit', 'Meera'].map(signUp),
  );
  const made = await akash.agent.post(`${API}/groups`).send({ name: 'Goa Trip', type: 'trip' });
  const group = made.body.data;
  const link = await akash.agent.get(`${API}/groups/${group.id}/invite-link`);
  for (const u of [priya, rohit, meera]) {
    await u.agent.post(`${API}/invites/${link.body.data.token}/join`).expect(200);
  }
  await Notification.deleteMany({});
  return { akash, priya, rohit, meera, url: `${API}/groups/${group.id}`, groupId: group.id };
}

const equally = (...users) => users.map((u) => ({ user: u.id }));
const dinner = (payer, users, over = {}) => ({
  description: 'Dinner at Baga',
  category: 'food',
  amountPaise: 240000,
  paidBy: payer.id,
  splitType: 'equal',
  splits: equally(...users),
  ...over,
});
async function add(user, url, body) {
  return (await user.agent.post(`${url}/expenses`).send(body).expect(201)).body.data;
}
const nets = async (user, url) => {
  const { balances } = (await user.agent.get(`${url}/balances/simplified`).expect(200)).body.data;
  expect(Object.values(balances).reduce((a, b) => a + b, 0)).toBe(0);
  return balances;
};

describe('add an expense', () => {
  test('splits it, logs it and tells the others', async () => {
    const { akash, priya, rohit, meera, url } = await goaTrip();
    const e = await add(akash, url, dinner(akash, [akash, priya, rohit, meera]));
    expect(e).toMatchObject({ description: 'Dinner at Baga', amountPaise: 240000, version: 1 });
    expect(e.paidBy).toMatchObject({ id: akash.id, name: 'Akash' });
    expect(e.splits.map((s) => s.amountPaise)).toEqual([60000, 60000, 60000, 60000]);
    expect(JSON.stringify(e)).not.toMatch(/@example|passwordHash/);

    expect(await ActivityLog.countDocuments({ action: 'expense_created' })).toBe(1);
    const notes = await Notification.find().lean();
    expect(notes.map((n) => String(n.user)).sort()).toEqual([priya.id, rohit.id, meera.id].sort());
    expect(notes[0].message).toBe('Akash added Dinner at Baga (₹2,400) in Goa Trip');
    expect(notes[0].link).toContain(`?expense=${e.id}`);
  });

  test('leftover paise go to the same people whatever order the app sends', async () => {
    const { akash, priya, rohit, url } = await goaTrip();
    for (const order of [
      [akash, priya, rohit],
      [rohit, priya, akash],
    ]) {
      const e = await add(akash, url, dinner(priya, order, { amountPaise: 100000 }));
      expect(e.splits.map((s) => [s.user.name, s.amountPaise])).toEqual([
        ['Akash', 33334],
        ['Priya', 33333],
        ['Rohit', 33333],
      ]);
    }
  });

  test('exact, percent and shares', async () => {
    const { akash, priya, rohit, url } = await goaTrip();
    const split = async (splitType, values) =>
      (
        await add(
          akash,
          url,
          dinner(akash, [], {
            amountPaise: 100000,
            splitType,
            splits: [akash, priya, rohit].map((u, i) => ({ user: u.id, ...values[i] })),
          }),
        )
      ).splits.map((s) => s.amountPaise);
    expect(
      await split('exact', [{ amountPaise: 90000 }, { amountPaise: 10000 }, { amountPaise: 0 }]),
    ).toEqual([90000, 10000]); // ₹0 means not in it
    expect(
      await split('percent', [{ percent: 33.34 }, { percent: 33.33 }, { percent: 33.33 }]),
    ).toEqual([33340, 33330, 33330]);
    expect(await split('shares', [{ shares: 2 }, { shares: 1 }, { shares: 1 }])).toEqual([
      50000, 25000, 25000,
    ]);
  });

  test('refuses anything that does not add up or does not belong', async () => {
    const { akash, priya, url } = await goaTrip();
    const stranger = await signUp('Stranger');
    const bad = [
      { amountPaise: 0 },
      { amountPaise: 10.5 },
      { amountPaise: -100 },
      { amountPaise: 1e15 },
      { description: '   ' },
      { category: 'magic' },
      { splits: [] },
      { splits: equally(akash, akash) },
      { splits: equally(akash, stranger) },
      { paidBy: stranger.id },
      { currency: 'USD', originalAmount: 10 },
      { splitType: 'exact', splits: [{ user: akash.id, amountPaise: 1 }] },
      { splitType: 'exact', splits: equally(akash, priya) },
      { splitType: 'percent', splits: [{ user: akash.id, percent: 99 }] },
      { splitType: 'percent', splits: equally(akash) },
      { splitType: 'shares', splits: [{ user: akash.id, shares: 0 }] },
      { splitType: 'shares', splits: equally(akash) },
    ];
    for (const over of bad) {
      const res = await akash.agent
        .post(`${url}/expenses`)
        .send(dinner(akash, [akash, priya], over));
      expect([over, res.status]).toEqual([over, 400]);
    }
    await stranger.agent
      .post(`${url}/expenses`)
      .send(dinner(akash, [akash]))
      .expect(404);
    await stranger.agent.get(`${url}/expenses`).expect(404);
    await stranger.agent.get(`${url}/balances/simplified`).expect(404);
    expect(await Expense.countDocuments()).toBe(0);
    expect(await ActivityLog.countDocuments({ targetType: 'expense' })).toBe(0);
  });

  test('not in an archived group', async () => {
    const { akash, url, groupId } = await goaTrip();
    await Group.updateOne({ _id: groupId }, { isArchived: true });
    await akash.agent
      .post(`${url}/expenses`)
      .send(dinner(akash, [akash]))
      .expect(409);
  });
});

describe('list and open', () => {
  test('newest day first, in pages, and only from this group', async () => {
    const { akash, url } = await goaTrip();
    const on = (description, date) =>
      add(akash, url, dinner(akash, [akash], { description, date: `2026-12-${date}T06:30:00Z` }));
    await on('Old', '10');
    await on('Newest, first', '20');
    await on('Newest, second', '20');
    const page = await akash.agent.get(`${url}/expenses?limit=2`).expect(200);
    expect(page.body.data.map((e) => e.description)).toEqual(['Newest, second', 'Newest, first']);
    expect(page.body.meta).toEqual({ page: 1, limit: 2, total: 3, totalPages: 2 });

    const other = await akash.agent.post(`${API}/groups`).send({ name: 'Flat', type: 'flat' });
    const otherUrl = `${API}/groups/${other.body.data.id}`;
    await akash.agent.get(`${otherUrl}/expenses/${page.body.data[0].id}`).expect(404);
    expect((await akash.agent.get(`${otherUrl}/expenses`)).body.data).toEqual([]);
  });
});

describe('edit', () => {
  test('someone whose 1% rounds to ₹0 stays in it, so a small edit still works', async () => {
    const { akash, priya, url } = await goaTrip();
    const splits = [
      { user: akash.id, percent: 99 },
      { user: priya.id, percent: 1 },
    ];
    const tea = await add(
      akash,
      url,
      dinner(akash, [], { amountPaise: 10, splitType: 'percent', splits }),
    );
    expect(tea.splits.map((s) => [s.amountPaise, s.percent])).toEqual([
      [10, 99],
      [0, 1],
    ]);
    const edit = { description: 'Tea', amountPaise: 1000, version: 1 };
    const res = await akash.agent.patch(`${url}/expenses/${tea.id}`).send(edit).expect(200);
    expect(res.body.data.splits.map((s) => s.amountPaise)).toEqual([990, 10]);
  });

  test('keeps old and new values, and moves the balances', async () => {
    const { akash, priya, url } = await goaTrip();
    const e = await add(priya, url, dinner(priya, [akash, priya]));
    const res = await priya.agent
      .patch(`${url}/expenses/${e.id}`)
      .send({ version: 1, amountPaise: 300000, paidBy: akash.id })
      .expect(200);
    expect(res.body.data.version).toBe(2);
    expect(res.body.data.splits.map((s) => s.amountPaise)).toEqual([150000, 150000]);
    expect(await nets(akash, url)).toEqual({ [akash.id]: 150000, [priya.id]: -150000 });

    const history = (await akash.agent.get(`${url}/expenses/${e.id}/history`).expect(200)).body
      .data;
    expect(history.map((h) => [h.action, h.actor.name])).toEqual([
      ['expense_created', 'Priya'],
      ['expense_edited', 'Priya'],
    ]);
    expect(history[1].changes.map((c) => c.field)).toEqual(['amountPaise', 'paidBy', 'splits']);
    expect(history[1].changes[0]).toMatchObject({ oldValue: 240000, newValue: 300000 });
  });

  test('two people editing at once: the second is told, nothing is lost', async () => {
    const { akash, priya, url } = await goaTrip();
    const e = await add(priya, url, dinner(priya, [akash, priya]));
    const results = await Promise.all(
      [akash, priya].map((u, i) =>
        u.agent.patch(`${url}/expenses/${e.id}`).send({ version: 1, description: `Edit ${i}` }),
      ),
    );
    expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
    expect(results.find((r) => r.status === 409).body.error.code).toBe('VERSION_CONFLICT');
    expect(await ActivityLog.countDocuments({ action: 'expense_edited' })).toBe(1);
  });

  test('saving with no changes does nothing', async () => {
    const { akash, priya, url } = await goaTrip();
    const e = await add(akash, url, dinner(akash, [akash, priya]));
    const body = { ...dinner(akash, [akash, priya]), version: 1, date: e.date };
    const res = await akash.agent.patch(`${url}/expenses/${e.id}`).send(body).expect(200);
    expect(res.body.data.version).toBe(1);
  });

  test('exact amounts must be sent again when the total changes', async () => {
    const { akash, url } = await goaTrip();
    const e = await add(
      akash,
      url,
      dinner(akash, [], {
        splitType: 'exact',
        splits: [{ user: akash.id, amountPaise: 240000 }],
      }),
    );
    await akash.agent
      .patch(`${url}/expenses/${e.id}`)
      .send({ version: 1, amountPaise: 100 })
      .expect(400);
  });

  test('someone who left stays in old expenses but cannot be added to new ones', async () => {
    const { akash, priya, url, groupId } = await goaTrip();
    const e = await add(akash, url, dinner(akash, [akash, priya]));
    await Group.updateOne(
      { _id: groupId, 'members.user': priya.id },
      { 'members.$.status': 'left' },
    );
    await akash.agent
      .patch(`${url}/expenses/${e.id}`)
      .send({ version: 1, description: 'Dinner by the beach' })
      .expect(200);
    await akash.agent
      .patch(`${url}/expenses/${e.id}`)
      .send({ version: 2, amountPaise: 100000 })
      .expect(409); // it would change what someone who is gone owes
    await akash.agent
      .post(`${url}/expenses`)
      .send(dinner(akash, [akash, priya]))
      .expect(400);
  });
});

describe('delete and restore', () => {
  test('leaves the list and the balances, and can come back', async () => {
    const { akash, priya, rohit, url } = await goaTrip();
    const e = await add(priya, url, dinner(priya, [akash, priya]));
    const one = `${url}/expenses/${e.id}`;

    await rohit.agent.delete(one).expect(403); // neither added it nor an admin
    await rohit.agent.patch(one).send({ version: 1, amountPaise: 1 }).expect(403);
    await priya.agent.delete(one).expect(200);
    await priya.agent.delete(one).expect(200); // twice is fine
    expect((await akash.agent.get(`${url}/expenses`)).body.data).toEqual([]);
    expect(await nets(akash, url)).toEqual({});
    expect((await akash.agent.get(one).expect(200)).body.data.isDeleted).toBe(true);
    const late = await priya.agent.patch(one).send({ version: 1, amountPaise: 1 }).expect(409);
    expect(late.body.error.code).toBe('EXPENSE_DELETED');

    await akash.agent.post(`${one}/restore`).expect(200); // the admin can too
    expect(await nets(akash, url)).toEqual({ [priya.id]: 120000, [akash.id]: -120000 });
    expect(await ActivityLog.countDocuments({ action: 'expense_deleted' })).toBe(1);
  });
});

describe('balances', () => {
  test('who pays whom, with the fewest payments', async () => {
    const { akash, priya, rohit, meera, url, groupId } = await goaTrip();
    const all = [akash, priya, rohit, meera];
    await add(akash, url, dinner(akash, all, { description: 'Hotel', amountPaise: 300000 }));
    await add(rohit, url, dinner(rohit, [priya, rohit, meera], { amountPaise: 75000 }));
    await add(priya, url, dinner(priya, all, { amountPaise: 320000 }));
    await add(akash, url, dinner(akash, all));

    const { body } = await akash.agent.get(`${url}/balances/simplified`).expect(200);
    expect(body.data.spentPaise).toBe(935000);
    expect(body.data.transfers.map((t) => [t.from.name, t.to.name, t.amountPaise])).toEqual([
      ['Meera', 'Akash', 240000],
      ['Rohit', 'Akash', 85000],
      ['Rohit', 'Priya', 80000],
    ]);

    // Only confirmed payments count.
    const pay = { group: groupId, from: meera.id, to: akash.id, amountPaise: 240000 };
    await Settlement.create({ ...pay, status: 'pending' });
    expect((await nets(akash, url))[meera.id]).toBe(-240000);
    await Settlement.create({ ...pay, status: 'confirmed' });
    const after = await nets(akash, url);
    expect([after[meera.id], after[akash.id]]).toEqual([0, 85000]);

    const mine = (await priya.agent.get(`${url}/balances/me`).expect(200)).body.data;
    expect(mine.netPaise).toBe(80000);
    expect(mine.transfers).toHaveLength(1);
  });

  test('my totals over all groups, and my balance on each group', async () => {
    const { akash, priya, url } = await goaTrip();
    await add(akash, url, dinner(akash, [akash, priya]));
    const flat = (await akash.agent.post(`${API}/groups`).send({ name: 'Flat', type: 'flat' })).body
      .data;
    const link = await akash.agent.get(`${API}/groups/${flat.id}/invite-link`);
    await priya.agent.post(`${API}/invites/${link.body.data.token}/join`).expect(200);
    await add(
      priya,
      `${API}/groups/${flat.id}`,
      dinner(priya, [akash, priya], { amountPaise: 50000 }),
    );

    const summary = await akash.agent.get(`${API}/users/me/summary`).expect(200);
    expect(summary.body.data).toEqual({
      youOwePaise: 25000,
      youAreOwedPaise: 120000,
      netPaise: 95000,
    });
    const list = await akash.agent.get(`${API}/groups`).expect(200);
    expect(list.body.data.map((g) => [g.name, g.myBalancePaise])).toEqual([
      ['Flat', -25000],
      ['Goa Trip', 120000],
    ]);
  });
});
