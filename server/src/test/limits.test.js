import http from 'node:http';
import { jest } from '@jest/globals';
import request from 'supertest';
import { io as connect } from 'socket.io-client';
import { weeklyReminderEmail } from '../lib/emails/weeklyReminderEmail.js';
import { welcomeEmail } from '../lib/emails/welcomeEmail.js';
import { nudgeEmail } from '../lib/emails/nudgeEmail.js';
import { setIO } from '../socket/emit.js';
import { initSocket } from '../socket/index.js';
import { startTestDb, stopTestDb, clearTestDb } from './db.js';
import { API, app, signUp } from './helpers.js';

jest.setTimeout(60000);
beforeAll(startTestDb);
afterEach(async () => {
  delete process.env.TEST_RATE_LIMITS;
  await clearTestDb();
});
afterAll(stopTestDb);

const from = (ip, path, body) =>
  request(app)
    .post(API + path)
    .set('X-Forwarded-For', `${ip}, 76.76.21.9, 10.0.0.1`) // visitor, Vercel, Render
    .send(body);
const many = async (n, send) => {
  const seen = [];
  for (let i = 0; i < n; i += 1) seen.push((await send(i)).status);
  return seen;
};

describe('login limits', () => {
  test('one visitor with wrong passwords doesn’t lock out everybody else', async () => {
    await signUp('Asha');
    process.env.TEST_RATE_LIMITS = '1';
    const seen = await many(22, (i) =>
      from('1.1.1.1', '/auth/login', { email: `x${i}@example.com`, password: 'nope' }),
    );
    expect(seen.at(-1)).toBe(429);
    await from('2.2.2.2', '/auth/login', {
      email: 'asha@example.com',
      password: 'correct-horse',
    }).expect(200);
  });

  test('guessing one account’s password is stopped, also from many addresses', async () => {
    await signUp('Ravi');
    process.env.TEST_RATE_LIMITS = '1';
    const seen = await many(21, (i) =>
      from(`3.3.3.${i}`, '/auth/login', { email: 'RAVI@example.com', password: `nope${i}` }),
    );
    expect(seen.at(-1)).toBe(429);
  });

  test('logging in properly never counts', async () => {
    await signUp('Meera');
    process.env.TEST_RATE_LIMITS = '1';
    const right = { email: 'meera@example.com', password: 'correct-horse' };
    const seen = await many(24, () => from('4.4.4.4', '/auth/login', right));
    expect(seen).toEqual(Array(24).fill(200));
  });

  test('nobody can fill someone’s inbox with reset emails', async () => {
    process.env.TEST_RATE_LIMITS = '1';
    const seen = await many(6, (i) =>
      from(`5.5.5.${i}`, '/auth/forgot-password', { email: 'victim@example.com' }),
    );
    expect(seen).toEqual([200, 200, 200, 200, 200, 429]);
  });
});

test('a flood of logins doesn’t make the app stand still for everyone else', async () => {
  const asha = await signUp('Asha');
  const logins = Array.from({ length: 30 }, (_, i) =>
    from(`5.5.5.${i}`, '/auth/login', { email: `x${i}@example.com`, password: 'nope' }).then(
      (res) => res.status,
    ),
  );
  let isOver = false;
  const all = Promise.all(logins).finally(() => (isOver = true));
  let answered = 0;
  while (!isOver) {
    await asha.agent.get(`${API}/auth/me`).expect(200);
    answered += 1;
  }
  const seen = await all;
  expect(answered).toBeGreaterThan(8); // it was 1 or 2 when all passwords were checked together
  expect(new Set(seen)).toEqual(new Set([401, 503])); // the last ones hear that it is busy
  await from('6.6.6.6', '/auth/login', {
    email: 'asha@example.com',
    password: 'correct-horse',
  }).expect(200);
});

test('live updates stop when a device is logged out, and need a real login', async () => {
  const server = http.createServer(app);
  const io = initSocket(server);
  await new Promise((done) => server.listen(0, done));
  const url = `http://127.0.0.1:${server.address().port}`;
  const open = (Cookie) =>
    new Promise((done) => {
      const s = connect(url, { extraHeaders: { Cookie }, reconnection: false, forceNew: true });
      s.on('connect', () => done(s));
      s.on('connect_error', (err) => done(err.message));
    });
  try {
    const u = await signUp('Asha');
    const cookie = u.cookies.map((c) => c.split(';')[0]).join('; ');
    expect(await open('access_token=nope')).toBe('UNAUTHORIZED');
    const socket = await open(cookie);
    expect(socket.connected).toBe(true);
    const closed = new Promise((done) => socket.on('disconnect', done));
    await u.agent.post(`${API}/auth/logout`).expect(200);
    expect(await closed).toBe('io server disconnect');
    expect(await open(cookie)).toBe('UNAUTHORIZED');
  } finally {
    setIO(null);
    await io.close();
  }
});

test('a name or group that looks like a website never becomes a link in our emails', () => {
  const appUrl = 'https://www.splitzy.space';
  const evil = 'evil.com/free';
  const mails = [
    welcomeEmail({ name: evil, appUrl }),
    nudgeEmail({ name: evil, from: evil, groupName: evil, amount: '₹5', appUrl, link: '/x' }),
    weeklyReminderEmail({
      name: evil,
      total: '₹5',
      items: [{ to: evil, groupName: evil, amount: '₹5' }],
      appUrl,
    }),
  ];
  mails.forEach((m) => expect(m.subject + m.text + m.html).not.toMatch(/evil\.com/));
});
