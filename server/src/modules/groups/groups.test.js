import mongoose from 'mongoose';
import request from 'supertest';
import { MAX_GROUP_MEMBERS } from '@splitzy/shared';
import { createApp } from '../../app.js';
import { startTestDb, stopTestDb, clearTestDb } from '../../test/db.js';
import { ActivityLog } from '../activity/activityLog.model.js';
import { Notification } from '../notifications/notification.model.js';
import { Group } from './group.model.js';
import { signUpWith } from '../../test/signup.js';

const app = createApp();
const API = '/api/v1';

beforeAll(startTestDb);
afterEach(clearTestDb);
afterAll(stopTestDb);

async function signUp(name) {
  const agent = request.agent(app);
  const email = `${name.toLowerCase().replace(/\s/g, '.')}@example.com`;
  const res = await signUpWith(agent, {
    name,
    email,
    password: 'correct-horse',
    upiId: `${name.split(' ')[0]}@okaxis`,
  });
  return { agent, id: res.body.data.user.id };
}

async function newGroup(user, body = { name: 'Goa Trip', type: 'trip' }) {
  const res = await user.agent.post(`${API}/groups`).send(body).expect(201);
  return res.body.data;
}

const linkOf = async (user, group) =>
  (await user.agent.get(`${API}/groups/${group.id}/invite-link`).expect(200)).body.data;

describe('create, list and open groups', () => {
  test('the creator is the only member and the admin', async () => {
    const akash = await signUp('Akash Sharma');
    const group = await newGroup(akash, {
      name: '  Goa Trip ',
      type: 'trip',
      budgetPaise: 4000000,
    });

    expect(group).toMatchObject({ name: 'Goa Trip', type: 'trip', budgetPaise: 4000000 });
    expect(group.myRole).toBe('admin');
    expect(group.members).toHaveLength(1);
    expect(group.members[0]).toMatchObject({ id: akash.id, name: 'Akash Sharma', role: 'admin' });
    expect(JSON.stringify(group)).not.toMatch(/invite|email|passwordHash/i);
    expect(await ActivityLog.countDocuments({ action: 'group_created' })).toBe(1);
  });

  test.each([
    ['no name', { type: 'trip' }, 'name'],
    ['a blank name', { name: '   ' }, 'name'],
    ['a name over 80 letters', { name: 'x'.repeat(81) }, 'name'],
    ['a hidden type', { name: 'A', type: 'direct' }, 'type'],
    [
      'a budget with paise as decimals',
      { name: 'A', type: 'trip', budgetPaise: 10.5 },
      'budgetPaise',
    ],
    ['a budget on a flat', { name: 'A', type: 'flat', budgetPaise: 100 }, 'budgetPaise'],
  ])('refuses %s', async (_what, body, field) => {
    const akash = await signUp('Akash');
    const res = await akash.agent.post(`${API}/groups`).send(body).expect(400);
    expect(res.body.error.details.map((d) => d.field)).toContain(field);
    expect(await Group.countDocuments()).toBe(0);
  });

  test('I only see my own groups, newest first', async () => {
    const akash = await signUp('Akash');
    const priya = await signUp('Priya');
    await newGroup(akash, { name: 'Flat 302', type: 'flat' });
    await newGroup(akash, { name: 'Chai gang', type: 'food' });
    const hers = await newGroup(priya, { name: 'Private', type: 'food' });

    const res = await akash.agent.get(`${API}/groups`).expect(200);
    expect(res.body.data.map((g) => g.name)).toEqual(['Chai gang', 'Flat 302']);
    await akash.agent.get(`${API}/groups/${hers.id}`).expect(404);
    await akash.agent.get(`${API}/groups/${hers.id}/invite-link`).expect(404);
    await request(app).get(`${API}/groups`).expect(401);
  });
});

describe('invite link', () => {
  test('stays the same each time it is shown, and is not stored', async () => {
    const akash = await signUp('Akash');
    const group = await newGroup(akash);
    const link = await linkOf(akash, group);
    expect(link.token).toMatch(/^[\w-]{24}$/);
    expect((await linkOf(akash, group)).token).toBe(link.token);
    const days = (new Date(link.expiresAt) - Date.now()) / 86_400_000;
    expect(days).toBeGreaterThan(6.99);
    expect(days).toBeLessThanOrEqual(7);
    const raw = await mongoose.connection.db.collection('groups').findOne({});
    expect(JSON.stringify(raw)).not.toContain(link.token);
  });

  test('anyone can preview it, but sees first names only', async () => {
    const akash = await signUp('Akash Sharma');
    const { token } = await linkOf(akash, await newGroup(akash));
    const res = await request(app).get(`${API}/invites/${token}`).expect(200);
    expect(res.body.data).toEqual({
      name: 'Goa Trip',
      type: 'trip',
      invitedBy: 'Akash',
      memberCount: 1,
      memberNames: ['Akash'],
      isFull: false,
    });
  });

  test('a friend joins, once, and the others are told', async () => {
    const akash = await signUp('Akash');
    const priya = await signUp('Priya');
    const group = await newGroup(akash);
    const { token } = await linkOf(akash, group);

    await request(app).post(`${API}/invites/${token}/join`).expect(401);
    const first = await priya.agent.post(`${API}/invites/${token}/join`).expect(200);
    expect(first.body.data).toEqual({ groupId: group.id, alreadyMember: false });
    const again = await priya.agent.post(`${API}/invites/${token}/join`).expect(200);
    expect(again.body.data.alreadyMember).toBe(true);

    const res = await akash.agent.get(`${API}/groups/${group.id}`).expect(200);
    expect(res.body.data.members.map((m) => [m.name, m.role])).toEqual([
      ['Akash', 'admin'],
      ['Priya', 'member'],
    ]);
    expect(await ActivityLog.countDocuments({ action: 'member_joined' })).toBe(1);
    const notes = await Notification.find().lean();
    expect(notes.map((n) => [String(n.user), n.message])).toEqual([
      [akash.id, 'Priya joined Goa Trip'],
    ]);
  });

  test('members can share it; only an admin can replace it or turn it off', async () => {
    const akash = await signUp('Akash');
    const priya = await signUp('Priya');
    const group = await newGroup(akash);
    const url = `${API}/groups/${group.id}/invite-link`;
    const { token } = await linkOf(akash, group);
    await priya.agent.post(`${API}/invites/${token}/join`).expect(200);

    expect((await linkOf(priya, group)).token).toBe(token);
    await priya.agent.post(url).expect(403);
    await priya.agent.delete(url).expect(403);

    const fresh = (await akash.agent.post(url).expect(200)).body.data.token;
    expect(fresh).not.toBe(token);
    await request(app).get(`${API}/invites/${token}`).expect(404);
    await request(app).get(`${API}/invites/${fresh}`).expect(200);

    await akash.agent.delete(url).expect(200);
    expect(await linkOf(akash, group)).toEqual({ token: null, expiresAt: null });
    const gone = await request(app).get(`${API}/invites/${fresh}`).expect(404);
    expect(gone.body.error.code).toBe('INVITE_INVALID');
  });

  test('stops working after it expires', async () => {
    const akash = await signUp('Akash');
    const priya = await signUp('Priya');
    const group = await newGroup(akash);
    const { token } = await linkOf(akash, group);
    await Group.updateOne({ _id: group.id }, { inviteExpiresAt: new Date(Date.now() - 1000) });

    await request(app).get(`${API}/invites/${token}`).expect(404);
    await priya.agent.post(`${API}/invites/${token}/join`).expect(404);
    expect(await linkOf(akash, group)).toEqual({ token: null, expiresAt: null });
  });

  test('two friends racing for the last place: only one gets it', async () => {
    const akash = await signUp('Akash');
    const priya = await signUp('Priya');
    const rohit = await signUp('Rohit');
    const group = await newGroup(akash);
    const { token } = await linkOf(akash, group);
    const filler = Array.from({ length: MAX_GROUP_MEMBERS - 2 }, () => ({
      user: new mongoose.Types.ObjectId(),
    }));
    await Group.updateOne({ _id: group.id }, { $push: { members: { $each: filler } } });

    const results = await Promise.all(
      [priya, rohit].map((u) => u.agent.post(`${API}/invites/${token}/join`)),
    );
    expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
    expect((await Group.findById(group.id)).members).toHaveLength(MAX_GROUP_MEMBERS);
  });

  test('someone who left can come back, as a normal member', async () => {
    const akash = await signUp('Akash');
    const priya = await signUp('Priya');
    const group = await newGroup(akash);
    const { token } = await linkOf(akash, group);
    await priya.agent.post(`${API}/invites/${token}/join`).expect(200);
    await Group.updateOne(
      { _id: group.id, 'members.user': priya.id },
      { 'members.$.status': 'left', 'members.$.role': 'admin' },
    );
    await priya.agent.get(`${API}/groups/${group.id}`).expect(404);
    await priya.agent.post(`${API}/invites/${token}/join`).expect(200);
    const res = await priya.agent.get(`${API}/groups/${group.id}`).expect(200);
    expect(res.body.data.myRole).toBe('member');
    expect((await Group.findById(group.id)).members).toHaveLength(2);
  });
});
