import request from 'supertest';
import { createApp } from '../../app.js';
import { startTestDb, stopTestDb, clearTestDb } from '../../test/db.js';
import { Notification } from './notification.model.js';
import { signUpWith } from '../../test/signup.js';

const app = createApp();

beforeAll(startTestDb);
afterEach(clearTestDb);
afterAll(stopTestDb);

async function signUp(email) {
  const agent = request.agent(app);
  const res = await signUpWith(agent, { name: 'Asha', email, password: 'correct-horse' });
  return { agent, userId: res.body.data.user._id ?? res.body.data.user.id };
}

const note = (user, message, isRead = false) =>
  Notification.create({ user, type: 'expense_added', message, isRead });

describe('notifications', () => {
  test('a new user gets an empty list, not an error', async () => {
    const { agent } = await signUp('new@example.com');
    const res = await agent.get('/api/v1/notifications').expect(200);
    expect(res.body.data.items).toEqual([]);
    expect(res.body.data.unreadCount).toBe(0);
  });

  test('lists only my notifications, newest first, with the unread count', async () => {
    const me = await signUp('me@example.com');
    const other = await signUp('other@example.com');
    await note(me.userId, 'first');
    await note(me.userId, 'second', true);
    await note(other.userId, 'not mine');

    const res = await me.agent.get('/api/v1/notifications').expect(200);
    expect(res.body.data.items.map((n) => n.message)).toEqual(['second', 'first']);
    expect(res.body.data.unreadCount).toBe(1);
  });

  test('mark one and mark all as read; cannot mark someone else’s', async () => {
    const me = await signUp('me@example.com');
    const other = await signUp('other@example.com');
    const mine = await note(me.userId, 'a');
    await note(me.userId, 'b');
    const theirs = await note(other.userId, 'c');

    await me.agent.patch(`/api/v1/notifications/${theirs._id}/read`).expect(404);
    const one = await me.agent.patch(`/api/v1/notifications/${mine._id}/read`).expect(200);
    expect(one.body.data.isRead).toBe(true);

    const all = await me.agent.patch('/api/v1/notifications/read-all').expect(200);
    expect(all.body.data.updated).toBe(1);
    const res = await me.agent.get('/api/v1/notifications').expect(200);
    expect(res.body.data.unreadCount).toBe(0);
  });

  test('needs login', async () => {
    await request(app).get('/api/v1/notifications').expect(401);
  });
});
