import { calculateGroupBalances } from '../modules/balances/balances.service.js';
import { Group } from '../modules/groups/group.model.js';
import { startTestDb, stopTestDb, clearTestDb } from './db.js';
import { API, trip } from './helpers.js';

// Four people do 150 random things in one group. After each one the money must still be right.

beforeAll(startTestDb);
afterEach(clearTestDb);
afterAll(stopTestDb);

/** The same "random" numbers every time for a seed, so a failure can be repeated. */
function dice(seed) {
  let n = seed;
  const next = () => {
    n = (n * 48271) % 2147483647;
    return n;
  };
  return { upTo: (max) => next() % max, pick: (list) => list[next() % list.length] };
}

test.each([1, 7, 2026])('random use, seed %i: balances always add up to ₹0', async (seed) => {
  const { upTo, pick } = dice(seed);
  const { akash, priya, rohit, mallory, id, url, token } = await trip();
  const people = [akash, priya, rohit, mallory];
  const join = (u) => u.agent.post(`${API}/invites/${token}/join`);
  await join(mallory);
  const expenses = [];
  const payments = [];
  const counts = {};

  const splitFor = (amountPaise) => {
    const who = people.filter(() => upTo(3));
    const list = who.length ? who : [pick(people)];
    const splitType = pick(['equal', 'exact', 'percent', 'shares']);
    let left = splitType === 'exact' ? amountPaise : 100;
    const splits = list.map((u, i) => {
      const part = i === list.length - 1 ? left : upTo(left + 1);
      left -= part;
      return {
        user: u.id,
        ...(splitType === 'exact' && { amountPaise: part }),
        ...(splitType === 'percent' && { percent: part }),
        ...(splitType === 'shares' && { shares: 1 + upTo(5) }),
      };
    });
    return { amountPaise, splitType, splits, paidBy: pick(people).id };
  };
  const steps = {
    add: async (u) => {
      const res = await u.agent
        .post(`${url}/expenses`)
        .send({ description: 'x', ...splitFor(1 + upTo(100_000)) });
      if (res.status === 201) expenses.push(res.body.data);
      return res;
    },
    edit: async (u) => {
      const e = pick(expenses);
      if (!e) return null;
      const res = await u.agent
        .patch(`${url}/expenses/${e.id}`)
        .send({ version: e.version, ...splitFor(1 + upTo(100_000)) });
      if (res.status === 200) Object.assign(e, res.body.data);
      return res;
    },
    remove: async (u) => {
      const e = pick(expenses);
      const res = e && (await u.agent.delete(`${url}/expenses/${e.id}`));
      if (res?.status === 200) Object.assign(e, res.body.data);
      return res;
    },
    restore: async (u) => {
      const e = pick(expenses);
      const res = e && (await u.agent.post(`${url}/expenses/${e.id}/restore`));
      if (res?.status === 200) Object.assign(e, res.body.data);
      return res;
    },
    pay: async (u) => {
      const { body } = await u.agent.get(`${url}/balances/me`);
      const debt = body.data?.transfers.find((t) => t.from.id === u.id);
      if (!debt) return null;
      const amountPaise = pick([debt.amountPaise, 1 + upTo(debt.amountPaise)]);
      const res = await u.agent.post(`${url}/settlements`).send({ to: debt.to.id, amountPaise });
      if (res.status === 201) payments.push(res.body.data);
      return res;
    },
    answer: async () => {
      const p = payments.pop();
      const to = p && people.find((u) => u.id === p.to.id);
      return (
        p && to.agent.post(`${url}/settlements/${p.id}/${pick(['confirm', 'confirm', 'reject'])}`)
      );
    },
    leave: (u) => u.agent.post(`${url}/leave`),
    join,
  };
  const often = [
    'add',
    'add',
    'edit',
    'edit',
    'remove',
    'restore',
    'pay',
    'pay',
    'pay',
    'answer',
    'answer',
    'answer',
    'leave',
    'join',
    'join',
  ];

  for (let i = 0; i < 150; i++) {
    const step = pick(often);
    const res = await steps[step](pick(people));
    if (res) {
      const key = `${step} ${res.status < 300 ? 'ok' : 'no'}`;
      counts[key] = (counts[key] ?? 0) + 1;
      expect([step, res.status < 500]).toEqual([step, true]);
    }
    const group = await Group.findById(id).lean();
    const net = await calculateGroupBalances(group._id);
    expect(Object.values(net).every(Number.isSafeInteger)).toBe(true);
    expect(Object.values(net).reduce((a, b) => a + b, 0)).toBe(0);
    const gone = group.members.filter((m) => m.status !== 'active').map((m) => net[m.user] ?? 0);
    expect(gone.every((paise) => paise === 0)).toBe(true);
  }
  // Each kind of step really happened.
  for (const step of ['add', 'edit', 'remove', 'pay', 'answer']) {
    expect(counts[`${step} ok`]).toBeGreaterThan(0);
  }
});
