import request from 'supertest';
import { createApp } from '../../app.js';
import { startTestDb, stopTestDb, clearTestDb } from '../../test/db.js';

const app = createApp();
const user = { name: 'Asha', email: 'asha@example.com', password: 'correct-horse' };

beforeAll(startTestDb);
afterEach(clearTestDb);
afterAll(stopTestDb);

const cookieNames = (res) => (res.headers['set-cookie'] || []).map((c) => c.split('=')[0]);

describe('auth', () => {
  test('signup sets httpOnly cookies and never returns the password hash', async () => {
    const res = await request(app).post('/api/v1/auth/signup').send(user).expect(201);
    expect(res.body.data.user.email).toBe(user.email);
    expect(res.body.data.user.passwordHash).toBeUndefined();
    expect(cookieNames(res)).toEqual(expect.arrayContaining(['access_token', 'refresh_token']));
    expect(res.headers['set-cookie'].join(';')).toMatch(/HttpOnly/);
  });

  test('duplicate email → 409', async () => {
    await request(app).post('/api/v1/auth/signup').send(user).expect(201);
    const res = await request(app).post('/api/v1/auth/signup').send(user).expect(409);
    expect(res.body.error.code).toBe('EMAIL_TAKEN');
  });

  test('validation errors use the standard error shape', async () => {
    const res = await request(app).post('/api/v1/auth/signup').send({ email: 'nope' }).expect(400);
    expect(res.body).toMatchObject({ success: false, error: { code: 'VALIDATION_ERROR' } });
  });

  test('login → me → refresh → logout', async () => {
    await request(app).post('/api/v1/auth/signup').send(user);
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

  test('protected route without cookie → 401', async () => {
    await request(app).get('/api/v1/auth/me').expect(401);
  });
});

describe('group membership guard', () => {
  test("non-member gets 404 for someone else's group", async () => {
    const agent = request.agent(app);
    await agent.post('/api/v1/auth/signup').send(user).expect(201);
    await agent.get('/api/v1/groups/64b7f0000000000000000000/expenses').expect(404);
  });
});
