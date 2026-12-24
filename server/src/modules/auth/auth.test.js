import { jest } from '@jest/globals';
import request from 'supertest';
import { createApp } from '../../app.js';
import { startTestDb, stopTestDb, clearTestDb } from '../../test/db.js';
import { User } from '../users/user.model.js';
import { AuthEvent } from './authEvent.model.js';
import { Session } from './session.model.js';
import { hasAccount, signUpWith } from '../../test/signup.js';
import * as authService from './auth.service.js';

const app = createApp();
const user = { name: 'Asha', email: 'asha@example.com', password: 'correct-horse' };

beforeAll(startTestDb);
afterEach(clearTestDb);
afterAll(stopTestDb);

const cookieNames = (res) => (res.headers['set-cookie'] || []).map((c) => c.split('=')[0]);

describe('auth', () => {
  test('signup sets httpOnly cookies and never returns the password hash', async () => {
    const res = await hasAccount(user);
    expect(res.body.data.user.email).toBe(user.email);
    expect(res.body.data.user.passwordHash).toBeUndefined();
    expect(cookieNames(res)).toEqual(expect.arrayContaining(['access_token', 'refresh_token']));
    expect(res.headers['set-cookie'].join(';')).toMatch(/HttpOnly/);
  });

  test('duplicate email → 409', async () => {
    await hasAccount(user);
    const res = await request(app).post('/api/v1/auth/signup').send(user).expect(409);
    expect(res.body.error.code).toBe('EMAIL_TAKEN');
  });

  test('validation errors use the standard error shape', async () => {
    const res = await request(app).post('/api/v1/auth/signup').send({ email: 'nope' }).expect(400);
    expect(res.body).toMatchObject({ success: false, error: { code: 'VALIDATION_ERROR' } });
  });

  test('login → me → refresh → logout', async () => {
    await hasAccount(user);
    const agent = request.agent(app);

    await agent
      .post('/api/v1/auth/login')
      .send({ email: user.email, password: 'wrong' })
      .expect(401);
    await agent
      .post('/api/v1/auth/login')
      .send({ email: user.email, password: user.password })
      .expect(200);

    const me = await agent.get('/api/v1/auth/me').expect(200);
    expect(me.body.data.user.name).toBe('Asha');

    await agent.post('/api/v1/auth/refresh').expect(200);
    await agent.post('/api/v1/auth/logout').expect(200);
    await agent.post('/api/v1/auth/refresh').expect(401);
  });

  test('a lost answer to a refresh does not log anyone out, an old token does', async () => {
    const { headers } = await hasAccount(user).then(() =>
      request(app)
        .post('/api/v1/auth/login')
        .send({ email: user.email, password: user.password })
        .expect(200),
    );
    const tokenIn = (h) =>
      h['set-cookie'].find((c) => c.startsWith('refresh_token=')).split(';')[0];
    const refresh = (cookie) => request(app).post('/api/v1/auth/refresh').set('Cookie', cookie);
    const first = tokenIn(headers);

    // Two at the same moment, and once more: all get the same new token.
    const answers = await Promise.all([refresh(first), refresh(first)]);
    answers.push(await refresh(first));
    expect(answers.map((r) => r.status)).toEqual([200, 200, 200]);
    const [second, ...same] = answers.map((r) => tokenIn(r.headers));
    expect(same).toEqual([second, second]);
    expect(second).not.toBe(first);

    // Once the new one is used, the first is worthless: it ends the login.
    const third = tokenIn((await refresh(second).expect(200)).headers);
    await refresh(first).expect(401);
    await refresh(third).expect(401);
  });

  test('a used token stops working after a minute', async () => {
    await hasAccount(user);
    const { headers } = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: user.email, password: user.password });
    const first = headers['set-cookie'].find((c) => c.startsWith('refresh_token=')).split(';')[0];
    const refresh = () => request(app).post('/api/v1/auth/refresh').set('Cookie', first);
    await refresh().expect(200);
    const now = Date.now();
    const clock = jest.spyOn(Date, 'now').mockReturnValue(now + 61_000);
    try {
      await refresh().expect(401);
    } finally {
      clock.mockRestore();
    }
  });

  test('protected route without cookie → 401', async () => {
    await request(app).get('/api/v1/auth/me').expect(401);
  });
});

describe('signup extras and activity', () => {
  test('signup saves an optional UPI ID and rejects a bad one', async () => {
    const res = await hasAccount({ ...user, upiId: 'asha@okaxis' });
    expect(res.body.data.user.upiId).toBe('asha@okaxis');

    const bad = await request(app)
      .post('/api/v1/auth/signup')
      .send({ ...user, email: 'b@example.com', upiId: 'not-a-upi' })
      .expect(400);
    expect(bad.body.error.details).toEqual([
      { field: 'upiId', message: 'Enter a valid UPI ID, e.g. name@okaxis' },
    ]);
  });

  test('wrong password uses the friendly message', async () => {
    await hasAccount(user);
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: user.email, password: 'nope-nope' })
      .expect(401);
    expect(res.body.error).toMatchObject({
      code: 'INVALID_CREDENTIALS',
      message: 'Email or password is incorrect.',
    });
  });

  test('records signup, failed login, login, logout and last seen times', async () => {
    const agent = request.agent(app);
    await signUpWith(agent, user);
    await agent.post('/api/v1/auth/login').send({ email: user.email, password: 'bad-pass' });
    await agent
      .post('/api/v1/auth/login')
      .send({ email: 'ghost@example.com', password: 'bad-pass' });
    await agent.post('/api/v1/auth/login').send(user).expect(200);
    await agent.post('/api/v1/auth/logout').expect(200);

    const events = await AuthEvent.find().sort({ createdAt: 1, _id: 1 }).lean();
    expect(events.map((e) => e.type)).toEqual([
      'signup',
      'login_failed',
      'login_failed',
      'login',
      'logout',
    ]);
    expect(events[2].user).toBeUndefined();
    expect(events[2].email).toBe('ghost@example.com');

    const saved = await User.findOne({ email: user.email }).lean();
    expect(saved.lastLoginAt).toBeInstanceOf(Date);
    expect(saved.lastActiveAt).toBeInstanceOf(Date);
  });
});

describe('forgot and reset password', () => {
  const forgot = (email) => request(app).post('/api/v1/auth/forgot-password').send({ email });
  const reset = (token, newPassword = 'brand-new-pass') =>
    request(app).post('/api/v1/auth/reset-password').send({ token, newPassword });

  test('same answer for known and unknown emails', async () => {
    await hasAccount(user);
    const known = await forgot(user.email).expect(200);
    const unknown = await forgot('nobody@example.com').expect(200);
    expect(known.body).toEqual(unknown.body);
    expect(known.body.data).toEqual({ sent: true });
  });

  test('reset works once, logs out every device, and the new password logs in', async () => {
    const agent = request.agent(app);
    await signUpWith(agent, user);
    const token = await authService.forgotPassword({ email: user.email });

    const stored = await User.findOne({ email: user.email })
      .select('+resetTokenHash +resetExpiresAt')
      .lean();
    expect(stored.resetTokenHash).toBeDefined();
    expect(stored.resetTokenHash).not.toBe(token); // only the hash is stored

    await reset(token).expect(200);
    expect(await Session.countDocuments()).toBe(0);
    await agent.post('/api/v1/auth/refresh').expect(401);

    const again = await reset(token, 'another-pass').expect(400);
    expect(again.body.error.code).toBe('RESET_TOKEN_INVALID');

    await request(app)
      .post('/api/v1/auth/login')
      .send({ email: user.email, password: user.password })
      .expect(401);
    await request(app)
      .post('/api/v1/auth/login')
      .send({ email: user.email, password: 'brand-new-pass' })
      .expect(200);

    const types = (await AuthEvent.find().lean()).map((e) => e.type);
    expect(types).toEqual(expect.arrayContaining(['password_reset_requested', 'password_reset']));
  });

  test('expired or made-up links are refused', async () => {
    await hasAccount(user);
    const token = await authService.forgotPassword({ email: user.email });
    await User.updateOne({ email: user.email }, { resetExpiresAt: new Date(Date.now() - 1000) });
    expect((await reset(token).expect(400)).body.error.code).toBe('RESET_TOKEN_INVALID');
    expect((await reset('x'.repeat(43)).expect(400)).body.error.code).toBe('RESET_TOKEN_INVALID');
  });

  test('short new password is a field error', async () => {
    const res = await reset('x'.repeat(43), 'short').expect(400);
    expect(res.body.error.details[0].field).toBe('newPassword');
  });

  test('a new link replaces the old one', async () => {
    await hasAccount(user);
    const first = await authService.forgotPassword({ email: user.email });
    const second = await authService.forgotPassword({ email: user.email });
    await reset(first).expect(400);
    await reset(second).expect(200);
  });
});

describe('group membership guard', () => {
  test("non-member gets 404 for someone else's group", async () => {
    const agent = request.agent(app);
    await signUpWith(agent, user);
    await agent.get('/api/v1/groups/64b7f0000000000000000000/expenses').expect(404);
  });
});
