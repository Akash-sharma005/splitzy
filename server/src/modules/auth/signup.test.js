import { jest } from '@jest/globals';
import request from 'supertest';
import { createApp } from '../../app.js';
import { signupCodeEmail } from '../../lib/emails/signupCodeEmail.js';
import { startTestDb, stopTestDb, clearTestDb } from '../../test/db.js';
import { codeFrom, hasAccount } from '../../test/signup.js';
import { User } from '../users/user.model.js';
import { AuthEvent } from './authEvent.model.js';
import { PendingSignup, codeFor } from './pendingSignup.model.js';

jest.setTimeout(60000);
const app = createApp();
const AUTH = '/api/v1/auth';
const asha = { name: 'Asha', email: 'asha@example.com', password: 'correct-horse' };
const wrong = (code) => (code === '000000' ? '111111' : '000000');

beforeAll(startTestDb);
afterEach(async () => {
  delete process.env.TEST_RATE_LIMITS;
  await clearTestDb();
});
afterAll(stopTestDb);

/** Fills in the form in a new browser. */
async function start(body = asha) {
  const agent = request.agent(app);
  const res = await agent.post(`${AUTH}/signup`).send(body).expect(201);
  const type = (code) => agent.post(`${AUTH}/signup/verify`).send({ code });
  return { agent, res, type, code: await codeFrom(res) };
}
const errorOf = async (sent, status = 400) => (await sent.expect(status)).body.error;
const waiting = async (agent) => (await agent.get(`${AUTH}/signup`).expect(200)).body.data.email;

describe('confirming your email', () => {
  test('there is no account and no login until the code is typed', async () => {
    const { agent, res, type, code } = await start({ ...asha, upiId: 'asha@okaxis' });
    expect(res.body.data).toEqual({ email: asha.email, emailSent: true });
    expect(JSON.stringify(res.body)).not.toContain(code);
    expect(res.headers['set-cookie'].join()).not.toMatch(/access_token|refresh_token/);
    expect(await User.countDocuments()).toBe(0);
    await agent.get(`${AUTH}/me`).expect(401);
    expect(await waiting(agent)).toBe(asha.email); // also after a reload

    const { body } = await type(`${code.slice(0, 3)} ${code.slice(3)}`).expect(201);
    expect(body.data.user).toMatchObject({ email: asha.email, upiId: 'asha@okaxis' });
    await agent.get(`${AUTH}/me`).expect(200);
    expect(await waiting(agent)).toBe(null);
    expect((await AuthEvent.find().lean()).map((e) => e.type)).toEqual(['signup']);
  });

  test('a stranger’s signup never stops the real owner', async () => {
    const stranger = await start({ ...asha, name: 'Not Asha', password: 'stranger-pass' });
    const owner = await start();
    await owner.type(owner.code).expect(201);
    expect((await errorOf(stranger.type(stranger.code), 409)).code).toBe('EMAIL_TAKEN');
    const all = await User.find().lean();
    expect(all.map((u) => u.name)).toEqual(['Asha']);
    const login = { email: asha.email, password: 'stranger-pass' };
    expect((await errorOf(request(app).post(`${AUTH}/login`).send(login), 401)).code).toBe(
      'INVALID_CREDENTIALS',
    );
  });

  test('a code only works in the browser that signed up', async () => {
    const one = await start();
    const two = await start();
    if (one.code !== two.code) await one.type(two.code).expect(400);
    const other = request(app).post(`${AUTH}/signup/verify`).send({ code: one.code });
    expect((await errorOf(other)).code).toBe('SIGNUP_EXPIRED');
    expect(await User.countDocuments()).toBe(0);
  });

  test('after 5 wrong codes the right one is refused too, until a new one is sent', async () => {
    const { agent, res, type, code } = await start();
    expect((await errorOf(type(wrong(code)))).message).toMatch('4 tries left');
    // All at the same moment: still only 5 in total.
    await Promise.all(Array.from({ length: 10 }, () => type(wrong(code)).expect(400)));
    expect((await errorOf(type(code))).code).toBe('CODE_EXPIRED');

    await agent.post(`${AUTH}/signup/resend`).expect(200);
    const next = codeFor(await PendingSignup.findOne());
    expect((await PendingSignup.findOne()).codeRound).toBe(2);
    if (next !== code) expect((await errorOf(type(code))).code).toBe('CODE_WRONG');
    await type(next).expect(201);
    expect(res.status).toBe(201);
  });

  test('"Send again" sends the same code, so a late first email still works', async () => {
    const { agent, type, code } = await start();
    await agent.post(`${AUTH}/signup/resend`).expect(200);
    await agent.post(`${AUTH}/signup/resend`).expect(200);
    await type(code).expect(201);
  });

  test('an old code stops working, and a new one can be sent', async () => {
    const { agent, type, code } = await start();
    await PendingSignup.updateOne({}, { codeExpiresAt: new Date(Date.now() - 1000) });
    expect((await errorOf(type(code))).code).toBe('CODE_EXPIRED');
    await agent.post(`${AUTH}/signup/resend`).expect(200);
    await type(codeFor(await PendingSignup.findOne())).expect(201);
  });

  test('two taps on "Send again" at once leave one working code', async () => {
    const { agent, type } = await start();
    await PendingSignup.updateOne({}, { tries: 5 });
    const twice = [1, 2].map(() => agent.post(`${AUTH}/signup/resend`).expect(200));
    await Promise.all(twice);
    const pending = await PendingSignup.findOne();
    expect(pending.codeRound).toBe(2);
    await type(codeFor(pending)).expect(201);
  });

  test('a signup is gone after a day', async () => {
    const { agent, type, code } = await start();
    await PendingSignup.updateOne({}, { expiresAt: new Date(Date.now() - 1000) });
    expect(await waiting(agent)).toBe(null);
    expect((await errorOf(type(code))).code).toBe('SIGNUP_EXPIRED');
    expect((await errorOf(agent.post(`${AUTH}/signup/resend`))).code).toBe('SIGNUP_EXPIRED');
  });

  test('typing the code again when the first answer got lost logs in, with one account', async () => {
    const { res, code } = await start();
    const send = () =>
      request(app)
        .post(`${AUTH}/signup/verify`)
        .set('Cookie', res.headers['set-cookie'])
        .send({ code });
    const all = await Promise.all([send(), send()]);
    expect(all.map((r) => r.status)).toEqual([201, 201]);
    await send().expect(201);
    expect(await User.countDocuments()).toBe(1);
    expect(await AuthEvent.countDocuments({ type: 'signup' })).toBe(1);
  });

  test('"Use a different email" forgets the signup in this browser', async () => {
    const { agent } = await start();
    await agent.delete(`${AUTH}/signup`).expect(200);
    expect(await waiting(agent)).toBe(null);
  });

  test('strange codes get a clear no', async () => {
    const { type } = await start();
    for (const bad of ['', '12345', '1234567', 'abcdef', { $ne: null }, ['123456'], null, 5]) {
      expect((await errorOf(type(bad))).code).toBe('VALIDATION_ERROR');
    }
    for (const t of ['x', '', 'undefined']) {
      const sent = request(app)
        .post(`${AUTH}/signup/verify`)
        .set('Cookie', `signup_token=${t}`)
        .send({ code: '123456' });
      expect((await errorOf(sent)).code).toBe('SIGNUP_EXPIRED');
    }
  });
});

describe('logging in', () => {
  const login = (agent, over = {}) =>
    agent.post(`${AUTH}/login`).send({ email: asha.email, password: asha.password, ...over });

  test('before the code was typed: carries on with the signup, also on another device', async () => {
    const { code } = await start();
    const phone = request.agent(app);
    expect((await errorOf(login(phone, { password: 'nope' }), 401)).code).toBe(
      'INVALID_CREDENTIALS',
    );
    expect(await waiting(phone)).toBe(null);
    expect((await errorOf(login(phone), 403)).code).toBe('EMAIL_NOT_VERIFIED');
    expect(await waiting(phone)).toBe(asha.email);
    await phone.post(`${AUTH}/signup/verify`).send({ code }).expect(201);
    await login(request.agent(app)).expect(200);
  });

  test('accounts from before this was built just log in', async () => {
    const { hashPassword } = await import('../../lib/passwords.js');
    const passwordHash = await hashPassword(asha.password);
    await User.collection.insertOne({
      name: 'Asha',
      email: asha.email,
      passwordHash,
      isDeleted: false,
    });
    await login(request.agent(app)).expect(200);
  });
});

test('nobody can fill someone’s inbox with codes', async () => {
  process.env.TEST_RATE_LIMITS = '1';
  const statuses = [];
  let cookie;
  for (let i = 0; i < 11; i += 1) {
    const path = i % 2 ? '/signup/resend' : '/signup';
    const sent = request(app)
      .post(AUTH + path)
      .set('X-Forwarded-For', `6.6.6.${i}`);
    if (i % 2) sent.set('Cookie', cookie);
    const res = await sent.send({ ...asha, email: 'victim@example.com' });
    if (!(i % 2)) cookie = res.headers['set-cookie'] ?? cookie;
    statuses.push(res.status);
  }
  expect(statuses.slice(0, 10).every((s) => s < 300)).toBe(true);
  expect(statuses[10]).toBe(429);
});

test('an email with an account can’t be signed up again', async () => {
  await hasAccount(asha);
  const again = request(app)
    .post(`${AUTH}/signup`)
    .send({ ...asha, email: 'ASHA@example.com' });
  expect((await errorOf(again, 409)).code).toBe('EMAIL_TAKEN');
  expect(
    await PendingSignup.countDocuments({ expiresAt: { $gt: new Date(Date.now() + 3600e3) } }),
  ).toBe(0);
});

test('the email has the code and how long it works', () => {
  const email = signupCodeEmail({ code: '012345', minutes: 30 });
  expect(email.subject).toBe('Your Splitzy code');
  expect(email.text).toContain('012345');
  expect(email.html).toContain('012345');
  expect(email.html).toContain('30 minutes');
});
