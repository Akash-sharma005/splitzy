import { jest } from '@jest/globals';
import jwt from 'jsonwebtoken';
import request from 'supertest';

// Set before the app is loaded: it reads its settings once.
process.env.GOOGLE_CLIENT_ID = 'test-client';
process.env.GOOGLE_CLIENT_SECRET = 'test-only';
process.env.CLIENT_URL = 'https://splitzy.test';
const { app } = await import('../../test/helpers.js');
const { startTestDb, stopTestDb, clearTestDb } = await import('../../test/db.js');
const { hasAccount } = await import('../../test/signup.js');
const { User } = await import('../users/user.model.js');
const { AuthEvent } = await import('./authEvent.model.js');
const { forgotPassword } = await import('./auth.service.js');

jest.setTimeout(60000);
const AUTH = '/api/v1/auth';
const SITE = 'https://splitzy.test';
const riya = { sub: '1001', name: 'Riya Shah', email: 'riya@gmail.com', email_verified: true };
const password = 'correct-horse';
const realFetch = globalThis.fetch;

beforeAll(startTestDb);
afterEach(async () => {
  globalThis.fetch = realFetch;
  delete process.env.TEST_RATE_LIMITS;
  await clearTestDb();
});
afterAll(stopTestDb);

/** Taps the button. Gives the browser and what Google was asked. */
async function leave(query = '', agent = request.agent(app)) {
  const res = await agent.get(`${AUTH}/google${query}`).expect(302);
  return { agent, res, asked: new URL(res.headers.location) };
}

/** A pretend Google that says this is `who`. */
function googleSays(who, asked, status = 200) {
  globalThis.fetch = jest.fn(async () => {
    const claims = {
      iss: 'https://accounts.google.com',
      aud: 'test-client',
      nonce: asked.searchParams.get('nonce'),
      exp: Math.floor(Date.now() / 1000) + 3600,
      ...who,
    };
    const body = status === 200 ? { id_token: jwt.sign(claims, 'x') } : { error: 'invalid_grant' };
    return new Response(JSON.stringify(body), { status });
  });
}

const comeBack = (agent, asked, extra = {}) =>
  agent
    .get(`${AUTH}/google/callback`)
    .query({ code: 'one-time', state: asked.searchParams.get('state'), ...extra })
    .expect(302);

/** The whole way: tap, pick an account, come back. */
async function withGoogle(who, query) {
  const { agent, asked } = await leave(query);
  googleSays(who, asked);
  const res = await comeBack(agent, asked);
  return { agent, to: res.headers.location, res };
}
const me = async (agent) => (await agent.get(`${AUTH}/me`).expect(200)).body.data.user;
const loggedOut = (agent) => agent.get(`${AUTH}/me`).expect(401);
const login = (email, pass = password) =>
  request(app).post(`${AUTH}/login`).send({ email, password: pass });

describe('going to Google', () => {
  test('asks for name and email only, and keeps the secret here', async () => {
    const { asked, res } = await leave();
    expect(asked.origin + asked.pathname).toBe('https://accounts.google.com/o/oauth2/v2/auth');
    expect(asked.searchParams.get('scope')).toBe('openid email profile');
    expect(asked.searchParams.get('redirect_uri')).toBe(`${SITE}${AUTH}/google/callback`);
    expect(asked.href).not.toContain('test-only');
    expect(res.headers['set-cookie'].join()).toMatch(/google_login=.*HttpOnly; SameSite=Lax/);
  });
});

describe('coming back', () => {
  test('the first time makes an account, the next time logs in to it', async () => {
    const first = await withGoogle(riya);
    expect(first.to).toBe(`${SITE}/welcome`);
    const user = await me(first.agent);
    expect(user).toMatchObject({ name: 'Riya Shah', email: riya.email, hasPassword: false });
    expect(user).not.toHaveProperty('googleId');

    // Also when the address of the Google account changed.
    const second = await withGoogle({ ...riya, email: 'riya.new@gmail.com' });
    expect(second.to).toBe(`${SITE}/app`);
    expect((await me(second.agent)).id).toBe(user.id);
    expect(await User.countDocuments()).toBe(1);
    expect(await AuthEvent.distinct('type')).toEqual(['login', 'signup']);
  });

  test('goes on to the invite link, but never to another site', async () => {
    const invite = await withGoogle(riya, '?redirect=%2Finvite%2Fabc%3Fx%3D1');
    expect(invite.to).toBe(`${SITE}/invite/abc?x=1`);
    for (const bad of ['https://evil.example', '//evil.example', '/\\evil.example', '/.//evil']) {
      const { to } = await withGoogle(riya, `?redirect=${encodeURIComponent(bad)}`);
      expect(to).toBe(`${SITE}/app`);
    }
  });

  test('a strange name still gives an account', async () => {
    const { agent } = await withGoogle({ ...riya, name: '\u202e ' });
    expect((await me(agent)).name).toBe('riya');
  });

  test('tapping twice makes one account', async () => {
    const [a, b] = [await leave(), await leave()];
    globalThis.fetch = async (_url, { body }) => {
      const mine = [a, b].find((t) => body.get('code') === t.asked.searchParams.get('nonce'));
      const claims = { ...riya, iss: 'accounts.google.com', aud: 'test-client' };
      claims.nonce = mine.asked.searchParams.get('nonce');
      const token = jwt.sign(claims, 'x', { expiresIn: 60 });
      return new Response(JSON.stringify({ id_token: token }));
    };
    await Promise.all(
      [a, b].map((t) => comeBack(t.agent, t.asked, { code: t.asked.searchParams.get('nonce') })),
    );
    expect((await me(a.agent)).id).toBe((await me(b.agent)).id);
    expect(await User.countDocuments()).toBe(1);
  });
});

describe('someone who already has an account', () => {
  test('gets the same account, and the password still works', async () => {
    await hasAccount({ name: 'Riya', email: 'ri.ya@gmail.com', password });
    const { agent, to } = await withGoogle({ ...riya, email: 'Ri.Ya@gmail.com' });
    expect(to).toBe(`${SITE}/app`);
    expect(await me(agent)).toMatchObject({ name: 'Riya', hasPassword: true });
    expect(await User.countDocuments()).toBe(1);
    await login(riya.email).expect(200);
    expect(await AuthEvent.countDocuments({ type: 'google_linked' })).toBe(1);
  });

  const makeOld = () =>
    User.collection.updateOne({}, { $set: { createdAt: new Date('2026-12-21') } });

  test('from before the emailed codes: a password nobody proved stops working', async () => {
    const stranger = request.agent(app);
    await hasAccount({ name: 'Riya', email: riya.email, password });
    await stranger.post(`${AUTH}/login`).send({ email: riya.email, password }).expect(200);
    await makeOld();
    const { agent } = await withGoogle(riya);
    expect((await me(agent)).hasPassword).toBe(false);
    await loggedOut(stranger);
    await login(riya.email).expect(401);
  });

  test('from before the emailed codes, but reset by email: keeps the password', async () => {
    await hasAccount({ name: 'Riya', email: riya.email, password });
    await makeOld();
    const token = await forgotPassword({ email: riya.email });
    const newPassword = 'battery-staple';
    await request(app).post(`${AUTH}/reset-password`).send({ token, newPassword }).expect(200);
    await withGoogle(riya);
    await login(riya.email, newPassword).expect(200);
  });

  test('with an address Google does not run: asks for the password', async () => {
    await hasAccount({ name: 'Asha', email: 'asha@example.com', password });
    const { agent, to } = await withGoogle({ ...riya, email: 'asha@example.com' });
    expect(to).toBe(`${SITE}/login?google=password`);
    await loggedOut(agent);
    // A company address that Google runs is fine.
    const work = await withGoogle({ ...riya, email: 'asha@example.com', hd: 'example.com' });
    expect(work.to).toBe(`${SITE}/app`);
  });
});

describe('without a password', () => {
  test('a password never works, until one is chosen with the emailed link', async () => {
    const { agent } = await withGoogle(riya);
    await login(riya.email).expect(401);
    const change = { currentPassword: 'undefined', newPassword: 'battery-staple' };
    await agent.patch('/api/v1/users/me/password').send(change).expect(400);

    const token = await forgotPassword({ email: riya.email });
    const reset = { token, newPassword: 'battery-staple' };
    await request(app).post(`${AUTH}/reset-password`).send(reset).expect(200);
    const res = await login(riya.email, 'battery-staple').expect(200);
    expect(res.body.data.user.hasPassword).toBe(true);
    expect((await withGoogle(riya)).to).toBe(`${SITE}/app`);
  });
});

describe('when it goes wrong', () => {
  test('nobody gets in with an answer that is not for this login', async () => {
    const wrong = [
      { nonce: 'another' },
      { aud: 'another-app' },
      { iss: 'https://evil.example' },
      { exp: 1000 },
      { sub: '' },
    ];
    for (const claim of wrong) {
      const { agent, to } = await withGoogle({ ...riya, ...claim });
      expect(to).toBe(`${SITE}/login?google=failed`);
      await loggedOut(agent);
    }
    expect((await withGoogle({ ...riya, email_verified: false })).to).toMatch(/google=email$/);
    expect(await User.countDocuments()).toBe(0);
  });

  test('only the browser that asked can come back, and only once', async () => {
    const { agent, asked } = await leave();
    googleSays(riya, asked);
    const other = await comeBack(request.agent(app), asked);
    expect(other.headers.location).toMatch(/google=expired$/);
    expect((await comeBack(agent, asked, { state: 'x' })).headers.location).toMatch(/expired$/);
    expect((await comeBack(agent, asked)).headers.location).toMatch(/expired$/); // cookie is gone
    expect(globalThis.fetch).not.toHaveBeenCalled();
  });

  test('changing your mind, or Google not answering, brings you back to your form', async () => {
    const { agent, asked } = await leave('?from=signup&redirect=/invite/abc');
    const no = await comeBack(agent, asked, { code: undefined, error: 'access_denied' });
    expect(no.headers.location).toBe(`${SITE}/signup?google=cancelled&redirect=%2Finvite%2Fabc`);

    const again = await leave();
    googleSays(riya, again.asked, 400);
    const failed = await comeBack(again.agent, again.asked);
    expect(failed.headers.location).toMatch(/google=failed$/);
  });

  test('too many times: a page, not computer text', async () => {
    process.env.TEST_RATE_LIMITS = '1';
    let last;
    for (let i = 0; i < 61; i += 1) last = await request(app).get(`${AUTH}/google/callback`);
    expect(last.headers.location).toBe(`${SITE}/login?google=busy`);
  });
});
