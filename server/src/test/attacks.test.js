import { randomBytes } from 'node:crypto';
import mongoose from 'mongoose';
import request from 'supertest';
import { calculateGroupBalances } from '../modules/balances/balances.service.js';
import { Group } from '../modules/groups/group.model.js';
import { MAX_GROUP_MEMBERS } from '@splitzy/shared';
import { Notification } from '../modules/notifications/notification.model.js';
import { Settlement } from '../modules/settlements/settlement.model.js';
import { Expense } from '../modules/expenses/expense.model.js';
import { User } from '../modules/users/user.model.js';
import { forgotPassword } from '../modules/auth/auth.service.js';
import { startTestDb, stopTestDb, clearTestDb } from './db.js';
import { API, app, jpeg, read, signUp, trip } from './helpers.js';
import { codeFrom, hasAccount } from './signup.js';

// What someone with bad intentions, or two people tapping at the same moment, could try.

beforeAll(startTestDb);
afterEach(clearTestDb);
afterAll(stopTestDb);

const cookieOf = (user, name) => user.cookies.find((c) => c.startsWith(`${name}=`)).split(';')[0];
const sumOf = (net) => Object.values(net).reduce((a, b) => a + b, 0);

describe('a login that has ended', () => {
  test.each([
    ['log out', (u) => u.agent.post(`${API}/auth/logout`)],
    ['log out everywhere', (u) => u.agent.post(`${API}/auth/logout-all`)],
  ])('%s: a copied cookie stops working at once', async (_n, end) => {
    const u = await signUp('Asha');
    const stolen = cookieOf(u, 'access_token');
    await request(app).get(`${API}/auth/me`).set('Cookie', stolen).expect(200);
    await end(u).expect(200);
    await request(app).get(`${API}/auth/me`).set('Cookie', stolen).expect(401);
  });

  test('changing the password logs other devices out at once, not this one', async () => {
    const u = await signUp('Asha');
    const stolen = cookieOf(u, 'access_token');
    await u.agent
      .patch(`${API}/users/me/password`)
      .send({ currentPassword: 'correct-horse', newPassword: 'battery-staple' })
      .expect(200);
    await request(app).get(`${API}/auth/me`).set('Cookie', stolen).expect(401);
    await read(u, '/auth/me');
  });

  test('changing the password cancels a reset link that was already sent', async () => {
    const u = await signUp('Asha');
    const token = await forgotPassword({ email: 'asha@example.com' });
    await u.agent
      .patch(`${API}/users/me/password`)
      .send({ currentPassword: 'correct-horse', newPassword: 'battery-staple' })
      .expect(200);
    await request(app)
      .post(`${API}/auth/reset-password`)
      .send({ token, newPassword: 'attacker-wins' })
      .expect(400);
  });

  test('a refresh cookie or a forged token is not a login', async () => {
    const u = await signUp('Asha');
    const refresh = cookieOf(u, 'refresh_token').split('=')[1];
    const none = `${Buffer.from('{"alg":"none"}').toString('base64url')}.${Buffer.from(JSON.stringify({ sub: u.id })).toString('base64url')}.`;
    for (const t of [refresh, none, 'x', '']) {
      await request(app).get(`${API}/auth/me`).set('Cookie', `access_token=${t}`).expect(401);
    }
  });
});

describe('emails and passwords', () => {
  test('an address with a dash at Yahoo keeps its dash, so it stays that person’s', async () => {
    await hasAccount({ name: 'A', email: 'asha-work@yahoo.com', password: 'correct-horse' });
    expect((await User.findOne().lean()).email).toBe('asha-work@yahoo.com');
  });

  test('objects and lists instead of text never log in or break anything', async () => {
    await signUp('Asha');
    for (const bad of [{ $ne: null }, ['asha@example.com'], { $gt: '' }, 5, null, true]) {
      const a = await request(app).post(`${API}/auth/login`).send({ email: bad, password: 'x' });
      const b = await request(app)
        .post(`${API}/auth/login`)
        .send({ email: 'asha@example.com', password: bad });
      const c = await request(app).post(`${API}/auth/forgot-password`).send({ email: bad });
      const d = await request(app)
        .post(`${API}/auth/reset-password`)
        .send({ token: bad, newPassword: 'whatever-1' });
      expect([a, b, d].every((r) => [400, 401].includes(r.status))).toBe(true);
      expect(c.status).toBeLessThan(500);
    }
  });

  test('signing up twice at the same moment makes one account and a clear message', async () => {
    const started = await Promise.all(
      [1, 2, 3].map(() =>
        request(app)
          .post(`${API}/auth/signup`)
          .send({ name: 'A', email: 'same@example.com', password: 'correct-horse' })
          .expect(201),
      ),
    );
    const go = async (res) =>
      request(app)
        .post(`${API}/auth/signup/verify`)
        .set('Cookie', res.headers['set-cookie'])
        .send({ code: await codeFrom(res) });
    const all = await Promise.all(started.map(go));
    expect(all.map((r) => r.status).sort()).toEqual([201, 409, 409]);
    expect(all.filter((r) => r.status === 409).map((r) => r.body.error.code)).toEqual([
      'EMAIL_TAKEN',
      'EMAIL_TAKEN',
    ]);
  });

  test('extra fields at sign-up and in the profile are ignored', async () => {
    const u = await signUp('Asha', {
      isDeleted: true,
      avatarUrl: 'http://x/y',
      _id: 'a'.repeat(24),
    });
    const res = await u.agent.patch(`${API}/users/me`).send({
      email: 'new@example.com',
      passwordHash: 'x',
      avatarUrl: 'http://x',
      isDeleted: true,
    });
    expect(res.body.data.user).toMatchObject({ email: 'asha@example.com' });
    expect(res.body.data.user.avatarUrl).toBeUndefined();
    expect(JSON.stringify(res.body)).not.toMatch(/passwordHash|resetToken/);
  });
});

describe('someone who is not in the group', () => {
  test('gets "not found" on every address of the group, and changes nothing', async () => {
    const { akash, priya, mallory, url, spend, pay, body } = await trip();
    const expense = (await spend(akash, 30000, [akash, priya])).body.data;
    const payment = (await pay(priya, akash, 100)).body.data;
    const e = `${url}/expenses/${expense.id}`;
    const s = `${url}/settlements/${payment.id}`;
    const tries = [
      ['get', url],
      ['patch', url, { name: 'x' }],
      ['delete', url],
      ['post', `${url}/archive`],
      ['post', `${url}/unarchive`],
      ['post', `${url}/leave`],
      ['get', `${url}/invite-link`],
      ['post', `${url}/invite-link`],
      ['delete', `${url}/invite-link`],
      ['patch', `${url}/members/${mallory.id}`, { role: 'admin' }],
      ['delete', `${url}/members/${priya.id}`],
      ['get', `${url}/expenses`],
      ['post', `${url}/expenses`, body(akash, 100, [akash])],
      ['get', e],
      ['patch', e, { version: 1, amountPaise: 1 }],
      ['delete', e],
      ['post', `${e}/restore`],
      ['get', `${e}/history`],
      ['post', `${e}/bill`],
      ['delete', `${e}/bill`],
      ['get', `${url}/settlements`],
      ['get', `${url}/settlements/pay-info?to=${akash.id}`],
      ['post', `${url}/settlements`, { to: akash.id, amountPaise: 1 }],
      ['post', `${s}/confirm`],
      ['post', `${s}/reject`],
      ['delete', s],
      ['get', `${url}/balances`],
      ['get', `${url}/balances/simplified`],
      ['get', `${url}/balances/me`],
      ['get', `${url}/activity`],
      ['get', `${url}/insights`],
      ['get', `${url}/budget`],
      ['get', `${url}/reminders/${priya.id}`],
      ['post', `${url}/reminders/${priya.id}`],
    ];
    for (const [method, path, data] of tries) {
      const res = await mallory.agent[method](path).send(data);
      expect([method, path, res.status]).toEqual([method, path, 404]);
      const out = await request(app)[method](path).send(data);
      expect([method, path, out.status]).toEqual([method, path, 401]);
    }
  });

  test('can’t reach another group’s expense or payment through their own group', async () => {
    const { akash, priya, mallory, spend, pay } = await trip();
    const expense = (await spend(akash, 30000, [akash, priya])).body.data;
    const payment = (await pay(priya, akash, 100)).body.data;
    const own = (await mallory.agent.post(`${API}/groups`).send({ name: 'Mine' })).body.data;
    const url = `${API}/groups/${own.id}`;
    for (const [m, p, d] of [
      ['get', `/expenses/${expense.id}`],
      ['patch', `/expenses/${expense.id}`, { version: 1, amountPaise: 1 }],
      ['delete', `/expenses/${expense.id}`],
      ['post', `/settlements/${payment.id}/confirm`],
      ['delete', `/settlements/${payment.id}`],
    ]) {
      expect((await mallory.agent[m](url + p).send(d)).status).toBe(404);
    }
    expect((await mallory.agent.get(`${url}/expenses/${expense.id}/history`)).body.data).toEqual(
      [],
    );
    await mallory.agent.post(`${API}/direct/${akash.id}`).expect(404);
  });

  test('someone who left can’t read or add any more', async () => {
    const { priya, url } = await trip();
    await priya.agent.post(`${url}/leave`).expect(200);
    await priya.agent.get(url).expect(404);
    await priya.agent.get(`${url}/expenses`).expect(404);
  });
});

describe('ids in capital letters are the same ids', () => {
  test('an admin can’t remove themself that way and leave the group without an admin', async () => {
    const { akash, id, url } = await trip();
    await akash.agent.delete(`${url}/members/${akash.id.toUpperCase()}`).expect(400);
    const group = await Group.findById(id).lean();
    expect(group.members.some((m) => m.role === 'admin' && m.status === 'active')).toBe(true);
  });

  test('nobody gets a two-person group with themself, or a second one with a friend', async () => {
    const { akash, priya } = await trip();
    await akash.agent.post(`${API}/direct/${akash.id.toUpperCase()}`).expect(400);
    const a = await akash.agent.post(`${API}/direct/${priya.id}`).expect(200);
    const b = await akash.agent.post(`${API}/direct/${priya.id.toUpperCase()}`).expect(200);
    expect(b.body.data.id).toBe(a.body.data.id);
  });

  test('one person can’t be in a split twice that way', async () => {
    const { akash, url, body, id } = await trip();
    const sent = body(akash, 1000, [akash]);
    sent.splits.push({ user: akash.id.toUpperCase() });
    await akash.agent.post(`${url}/expenses`).send(sent).expect(400);
    expect(await Expense.countDocuments({ group: id })).toBe(0);
  });
});

describe('strange input', () => {
  const odd = [
    null,
    [],
    {},
    [1],
    ['1'],
    { $gt: 0 },
    '',
    'abc',
    -1,
    0,
    1.5,
    1e300,
    true,
    '1e3',
    '9'.repeat(40),
  ];

  test('never breaks an expense: a clear "no" and nothing half saved', async () => {
    const { akash, priya, url, body, id } = await trip();
    const bad = [];
    for (const field of [
      'amountPaise',
      'paidBy',
      'splitType',
      'splits',
      'description',
      'category',
      'date',
      'notes',
      'currency',
    ]) {
      for (const value of odd) {
        const res = await akash.agent
          .post(`${url}/expenses`)
          .send({ ...body(akash, 1000, [akash, priya]), [field]: value });
        if (res.status >= 500) bad.push([field, value, res.status]);
      }
    }
    for (const splitType of ['equal', 'exact', 'percent', 'shares']) {
      for (const key of ['user', 'amountPaise', 'percent', 'shares']) {
        for (const value of odd) {
          const res = await akash.agent.post(`${url}/expenses`).send({
            ...body(akash, 1000, []),
            splitType,
            splits: [{ user: akash.id, amountPaise: 1000, percent: 100, shares: 1, [key]: value }],
          });
          if (res.status >= 500) bad.push([splitType, key, value, res.status]);
        }
      }
    }
    expect(bad).toEqual([]);
    for (const e of await Expense.find({ group: id }).lean()) {
      expect(e.splits.reduce((a, s) => a + s.amountPaise, 0)).toBe(e.amountPaise);
      expect(e.splits.every((s) => Number.isSafeInteger(s.amountPaise) && s.amountPaise > 0)).toBe(
        true,
      );
    }
    expect(sumOf(await calculateGroupBalances((await Group.findById(id))._id))).toBe(0);
  });

  test('never breaks groups, payments, profile or lists', async () => {
    const { akash, priya, url, spend } = await trip();
    await spend(akash, 1000, [priya]);
    const bad = [];
    const check = (res, ...what) => res.status >= 500 && bad.push([...what, res.status]);
    for (const v of odd) {
      for (const k of ['name', 'type', 'budgetPaise'])
        check(
          await akash.agent.post(`${API}/groups`).send({ name: 'x', type: 'trip', [k]: v }),
          'group',
          k,
          v,
        );
      for (const k of ['name', 'budgetPaise'])
        check(await akash.agent.patch(url).send({ [k]: v }), 'edit', k, v);
      check(await akash.agent.patch(`${url}/members/${priya.id}`).send({ role: v }), 'role', v);
      for (const k of ['to', 'amountPaise', 'method', 'note'])
        check(
          await priya.agent
            .post(`${url}/settlements`)
            .send({ to: akash.id, amountPaise: 9999, [k]: v }),
          'pay',
          k,
          v,
        );
      for (const k of ['name', 'upiId', 'defaultCurrency', 'emailReminders'])
        check(await priya.agent.patch(`${API}/users/me`).send({ [k]: v }), 'me', k, v);
      for (const k of ['currentPassword', 'newPassword'])
        check(
          await priya.agent
            .patch(`${API}/users/me/password`)
            .send({ currentPassword: 'nope-nope', newPassword: 'nope-nope', [k]: v }),
          'pw',
          k,
          v,
        );
    }
    const huge = '9'.repeat(20);
    for (const p of [
      '/expenses',
      '/activity',
      '/notifications',
      `/groups/${url.split('/').at(-1)}/expenses`,
      `/groups/${url.split('/').at(-1)}/settlements`,
      `/groups/${url.split('/').at(-1)}/activity`,
    ])
      for (const q of [
        `page=${huge}`,
        'page=1e9',
        'page[]=1',
        'page[$gt]=1',
        'limit=0',
        `limit=${huge}`,
        'page=9007199254740991',
        'category[]=food',
        'paidBy[$ne]=x',
        'from=x',
        'from[]=2026-01-01',
        'kind[]=people',
        'kind=constructor',
        'status[$ne]=x',
        'status[]=pending',
      ])
        check(await akash.agent.get(`${API}${p}?${q}`), p, q);
    for (const q of [
      'month=2026-13',
      'month[]=2026-12',
      'month=2099-12',
      'month=2000-01',
      'month=2026-12&category[]=food',
    ])
      for (const p of ['', '/expenses'])
        check(await akash.agent.get(`${API}/users/me/insights${p}?${q}`), p, q);
    for (const p of [
      '/photos/%E0%A4%A',
      '/groups/%00',
      '/groups/__proto__',
      '/invites/%E0%A4%A',
      `/invites/${'x'.repeat(5000)}`,
    ])
      check(await akash.agent.get(API + p), p);
    check(
      await akash.agent
        .post(`${API}/groups`)
        .set('Content-Type', 'application/json')
        .send('{"name":'),
      'half json',
    );
    check(await akash.agent.post(`${API}/groups`).send({ name: 'x'.repeat(200000) }), 'big json');
    check(
      await akash.agent
        .post(`${API}/groups`)
        .set('Content-Type', 'application/json; charset=nope')
        .send('{}'),
      'charset',
    );
    check(await akash.agent.post(`${API}/groups`), 'no body');
    expect(bad).toEqual([]);
  });

  test('dates far away are refused: one of them would freeze the group’s Insights', async () => {
    const { akash, url, body } = await trip();
    for (const date of ['0001-01-01', '1200-05-05', '9999-12-31', '2199-01-01']) {
      await akash.agent
        .post(`${url}/expenses`)
        .send({ ...body(akash, 100, [akash]), date })
        .expect(400);
    }
    await akash.agent
      .post(`${url}/expenses`)
      .send({ ...body(akash, 100, [akash]), date: '2024-02-29' })
      .expect(201);
  });

  test('half an emoji is never a crash', async () => {
    const half = '\ud83d';
    const login = (body) => request(app).post(`${API}/auth/login`).send(body);
    await login({ email: half, password: 'x' }).expect(400);
    await login({ email: 'a@example.com', password: half }).expect(401);
    await request(app).post(`${API}/auth/forgot-password`).send({ email: half }).expect(400);
  });

  test('names can’t be invisible', async () => {
    const { akash, url } = await trip();
    for (const name of ['\u200b\u200b', '\u2060', '\u202e', '\u0000']) {
      await akash.agent.post(`${API}/groups`).send({ name }).expect(400);
      await akash.agent.patch(`${API}/users/me`).send({ name }).expect(400);
      await akash.agent.patch(url).send({ name }).expect(400);
    }
    await akash.agent.patch(`${API}/users/me`).send({ name: 'आकाश 👨‍👩‍👧' }).expect(200);
  });

  test('photos: only a real small JPEG', async () => {
    const u = await signUp('Asha');
    const put = (buf, name = 'photo') =>
      u.agent.put(`${API}/users/me/photo`).attach(name, buf, 'a.jpg');
    await put(Buffer.from('<svg onload=alert(1)>')).expect(400);
    await put(Buffer.alloc(400 * 1024, 0xff)).expect(400);
    await put(Buffer.from([0xff, 0xd8, 0xff, 0xe0]), 'other').expect(400);
    await u.agent.put(`${API}/users/me/photo`).expect(400);
    // A small file that says it is 60,000 pixels wide would fill the memory of friends' phones.
    for (const [w, h] of [
      [60000, 60000],
      [1025, 10],
      [0, 320],
    ]) {
      await put(jpeg(w, h)).expect(400);
    }
    for (const broken of [jpeg(320, 320).subarray(0, 22), Buffer.from([0xff, 0xd8, 0xff, 0xe0])]) {
      await put(broken).expect(400);
    }
    for (let i = 0; i < 100; i++) {
      const noise = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff]), randomBytes(i)]);
      expect((await put(noise)).status).toBeLessThan(500);
    }
    const ok = await put(jpeg(320, 320)).expect(200);
    const res = await request(app).get(ok.body.data.user.avatarUrl).expect(200);
    expect(res.headers['content-type']).toMatch(/image\/jpeg/);
    expect(res.headers['x-content-type-options']).toBe('nosniff');
  });
});

describe('at the same moment', () => {
  const together = (...sends) => Promise.all(sends.map((s) => s.then((r) => r)));

  test('someone leaves while a friend adds an expense for them: nobody gone owes money', async () => {
    for (let i = 0; i < 6; i++) {
      const { akash, priya, id, url, spend } = await trip();
      await together(
        priya.agent.post(`${url}/leave`),
        spend(akash, 1000, [akash, priya]),
        spend(akash, 500, [priya]),
      );
      const group = await Group.findById(id);
      const net = await calculateGroupBalances(group._id);
      const active = group.members.some((m) => m.user.equals(priya.id) && m.status === 'active');
      expect(active || !net[priya.id]).toBe(true);
      await clearTestDb();
    }
  });

  test('a group is deleted or archived while an expense is added: no money gets lost in it', async () => {
    for (let i = 0; i < 6; i++) {
      const { akash, priya, id, url, spend } = await trip();
      const [gone] = await together(akash.agent.delete(url), spend(priya, 1000, [akash, priya]));
      const group = await Group.findById(id);
      if (gone.status === 200) expect(await calculateGroupBalances(group._id)).toEqual({});
      await clearTestDb();
    }
  });

  test('someone leaves while they say "I’ve paid": no payment is left hanging', async () => {
    for (let i = 0; i < 4; i++) {
      const { akash, priya, rohit, id, url, spend, pay } = await trip();
      await spend(akash, 1000, [priya]);
      const p = (await pay(priya, akash, 1000)).body.data;
      await together(
        akash.agent.post(`${url}/settlements/${p.id}/confirm`),
        priya.agent.post(`${url}/leave`),
        spend(rohit, 900, [priya, rohit]),
        pay(priya, rohit, 450),
      );
      const group = await Group.findById(id);
      const active = group.members.some((m) => m.user.equals(priya.id) && m.status === 'active');
      const net = await calculateGroupBalances(group._id);
      const waiting = await Settlement.countDocuments({
        group: id,
        status: 'pending',
        $or: [{ from: priya.id }, { to: priya.id }],
      });
      expect(active || (!net[priya.id] && !waiting)).toBe(true);
      expect(sumOf(net)).toBe(0);
      await clearTestDb();
    }
  });

  test('five taps on "I’ve paid" and "Yes, got it" count once', async () => {
    const { akash, priya, id, url, spend, pay } = await trip();
    await spend(akash, 1000, [priya]);
    const sent = await together(...Array.from({ length: 5 }, () => pay(priya, akash, 1000)));
    expect(sent.map((r) => r.status).sort()).toEqual([201, 409, 409, 409, 409]);
    const p = sent.find((r) => r.status === 201).body.data;
    const answers = await together(
      ...Array.from({ length: 4 }, () => akash.agent.post(`${url}/settlements/${p.id}/confirm`)),
      akash.agent.post(`${url}/settlements/${p.id}/reject`),
      priya.agent.delete(`${url}/settlements/${p.id}`),
    );
    expect(answers.filter((r) => r.status === 200)).toHaveLength(1);
    expect(answers.every((r) => r.status < 500)).toBe(true);
    expect(sumOf(await calculateGroupBalances((await Group.findById(id))._id))).toBe(0);
  });

  test('two edits of one expense: one wins, the other is told', async () => {
    const { akash, priya, url, spend } = await trip();
    const e = (await spend(akash, 1000, [akash, priya])).body.data;
    const res = await together(
      ...[2000, 3000, 4000].map((amountPaise) =>
        akash.agent.patch(`${url}/expenses/${e.id}`).send({ version: 1, amountPaise }),
      ),
    );
    expect(res.map((r) => r.status).sort()).toEqual([200, 409, 409]);
  });

  test('ten expenses at once are all saved', async () => {
    const { akash, priya, rohit, id, spend } = await trip();
    const who = [akash, priya, rohit];
    const res = await together(
      ...Array.from({ length: 10 }, (_, i) => spend(who[i % 3], 1000 + i, who)),
    );
    expect(res.map((r) => r.status)).toEqual(Array(10).fill(201));
    expect(sumOf(await calculateGroupBalances((await Group.findById(id))._id))).toBe(0);
  });

  test('both admins step down together: one admin stays', async () => {
    const { akash, priya, id, url } = await trip();
    await akash.agent.patch(`${url}/members/${priya.id}`).send({ role: 'admin' }).expect(200);
    await together(
      akash.agent.patch(`${url}/members/${akash.id}`).send({ role: 'member' }),
      priya.agent.patch(`${url}/members/${priya.id}`).send({ role: 'member' }),
    );
    const group = await Group.findById(id).lean();
    expect(
      group.members.filter((m) => m.role === 'admin' && m.status === 'active').length,
    ).toBeGreaterThan(0);
  });
});

describe('money of someone who left', () => {
  test('can’t be opened again by deleting, bringing back or editing an old expense', async () => {
    const { akash, priya, id, url, spend, pay } = await trip();
    const e = (await spend(akash, 1000, [priya])).body.data;
    const p = (await pay(priya, akash, 1000)).body.data;
    await akash.agent.post(`${url}/settlements/${p.id}/confirm`).expect(200);
    await priya.agent.post(`${url}/leave`).expect(200);
    await akash.agent.delete(`${url}/expenses/${e.id}`).expect(409);
    await akash.agent
      .patch(`${url}/expenses/${e.id}`)
      .send({ version: 1, amountPaise: 9000 })
      .expect(409);
    await akash.agent
      .patch(`${url}/expenses/${e.id}`)
      .send({ version: 1, description: 'Hotel Goa' })
      .expect(200);
    const net = await calculateGroupBalances((await Group.findById(id))._id);
    expect(net[priya.id]).toBe(0);
  });
});

describe('a second look', () => {
  test('a form on another website can’t do anything in someone’s name', async () => {
    const { akash, id, url, body } = await trip();
    const text = JSON.stringify(body(akash, 100, [akash]));
    for (const type of ['text/plain', 'application/x-www-form-urlencoded', 'multipart/form-data']) {
      const res = await akash.agent.post(`${url}/expenses`).set('Content-Type', type).send(text);
      expect([type, res.status]).toEqual([type, 400]);
    }
    expect(await Expense.countDocuments({ group: id })).toBe(0);
    // And the browser doesn't send the login along with it in the first place.
    expect(akash.cookies.every((c) => /HttpOnly/.test(c) && /SameSite=Lax/.test(c))).toBe(true);
    await akash.agent.get(`${url}/leave`).expect(404); // nothing changes by opening a link
  });

  test('hidden fields can’t change what I am allowed to do', async () => {
    const { akash, priya, url } = await trip();
    const send = (path, text) =>
      priya.agent.post(path).set('Content-Type', 'application/json').send(text);
    await send(`${API}/groups`, '{"name":"x","__proto__":{"role":"admin"}}').expect(201);
    await send(`${API}/groups`, '{"name":"x","constructor":{"prototype":{"role":"admin"}}}');
    expect({}.role).toBeUndefined();
    await priya.agent.patch(url).send({ name: 'Mine now' }).expect(403);
    await priya.agent.post(url).set('X-HTTP-Method-Override', 'DELETE').expect(404);
    const made = await akash.agent
      .post(`${API}/groups`)
      .send({ name: 'x', createdBy: priya.id, members: [{ user: priya.id }], isArchived: true })
      .expect(201);
    expect(made.body.data).toMatchObject({ isArchived: false, members: [{ id: akash.id }] });
    const e = await akash.agent
      .post(`${url}/expenses`)
      .send({
        description: 'Tea',
        amountPaise: 100,
        paidBy: akash.id,
        splitType: 'equal',
        splits: [{ user: akash.id }],
        createdBy: priya.id,
        isDeleted: true,
        version: 99,
      })
      .expect(201);
    expect(e.body.data).toMatchObject({
      createdBy: { id: akash.id },
      isDeleted: false,
      version: 1,
    });
  });

  test('a payment can’t be made to look answered, or be sent for someone else', async () => {
    const { akash, priya, url, spend } = await trip();
    await spend(akash, 1000, [priya]);
    const res = await priya.agent
      .post(`${url}/settlements`)
      .send({ to: akash.id, amountPaise: 10, status: 'confirmed', from: akash.id })
      .expect(201);
    expect(res.body.data).toMatchObject({ status: 'pending', from: { id: priya.id } });
  });

  test('nobody can read or tick off someone else’s notes', async () => {
    const { akash, mallory } = await trip();
    const [note] = await Notification.find({ user: akash.id }).lean();
    await mallory.agent.patch(`${API}/notifications/${note._id}/read`).expect(404);
    expect((await read(mallory, '/notifications')).items).toEqual([]);
  });

  test('the last place in a group goes to one person', async () => {
    const { mallory, id, token } = await trip();
    const late = await signUp('Late');
    const fill = Array.from({ length: MAX_GROUP_MEMBERS - 4 }, () => ({
      user: new mongoose.Types.ObjectId(),
    }));
    await Group.updateOne({ _id: id }, { $push: { members: { $each: fill } } });
    const res = await Promise.all(
      [mallory, late].map((u) => u.agent.post(`${API}/invites/${token}/join`).then((r) => r)),
    );
    expect(res.map((r) => r.status).sort()).toEqual([200, 409]);
  });

  test('an admin who left comes back as a member', async () => {
    const { akash, url, token } = await trip();
    await akash.agent.post(`${url}/leave`).expect(200);
    await akash.agent.post(`${API}/invites/${token}/join`).expect(200);
    expect((await read(akash, url.slice(API.length))).myRole).toBe('member');
  });

  test('very long or deep text is refused quickly', async () => {
    const { akash, url, body } = await trip();
    const long = 'a'.repeat(90_000);
    const deep = `{"name":${'['.repeat(40_000)}${']'.repeat(40_000)}}`;
    const started = Date.now();
    const answers = [
      await request(app)
        .post(`${API}/auth/login`)
        .send({ email: `${long}@x.com`, password: 'x' }),
      await request(app)
        .post(`${API}/auth/login`)
        .send({ email: '@'.repeat(90_000), password: 'x' }),
      await akash.agent.patch(`${API}/users/me`).send({ upiId: `${long}@` }),
      await akash.agent.patch(`${API}/users/me`).send({ upiId: `a@${long}` }),
      await akash.agent.post(`${url}/expenses`).send({ ...body(akash, 1, [akash]), date: long }),
      await akash.agent.post(`${API}/groups`).set('Content-Type', 'application/json').send(deep),
    ];
    expect(answers.every((r) => r.status >= 400 && r.status < 500)).toBe(true);
    expect(Date.now() - started).toBeLessThan(3000);
  });
});
