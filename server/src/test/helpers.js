import request from 'supertest';
import { createApp } from '../app.js';
import { signUpWith } from './signup.js';

// Shared by the attack tests: people, a group and quick ways to spend and pay.
export const app = createApp();
export const API = '/api/v1';

export async function signUp(name, extra = {}) {
  const agent = request.agent(app);
  const res = await signUpWith(agent, {
    name,
    email: `${name.toLowerCase()}@example.com`,
    password: 'correct-horse',
    ...extra,
  });
  return { agent, id: res.body.data.user.id, name, cookies: res.headers['set-cookie'] };
}

export const read = async (user, path) =>
  (await user.agent.get(`${API}${path}`).expect(200)).body.data;

/** Akash (admin), Priya and Rohit in a trip. Mallory is logged in but not in it. */
export async function trip() {
  const [akash, priya, rohit, mallory] = await Promise.all(
    ['Akash', 'Priya', 'Rohit', 'Mallory'].map((n) => signUp(n)),
  );
  const made = await akash.agent.post(`${API}/groups`).send({ name: 'Goa Trip', type: 'trip' });
  const { id } = made.body.data;
  const { token } = await read(akash, `/groups/${id}/invite-link`);
  for (const u of [priya, rohit]) {
    await u.agent.post(`${API}/invites/${token}/join`).expect(200);
  }
  const url = `${API}/groups/${id}`;
  const body = (payer, amountPaise, users) => ({
    description: 'Hotel',
    amountPaise,
    paidBy: payer.id,
    splitType: 'equal',
    splits: users.map((u) => ({ user: u.id })),
  });
  const spend = (payer, amountPaise, users) =>
    payer.agent.post(`${url}/expenses`).send(body(payer, amountPaise, users));
  const pay = (from, to, amountPaise) =>
    from.agent.post(`${url}/settlements`).send({ to: to.id, amountPaise, method: 'cash' });
  return { akash, priya, rohit, mallory, id, url, token, body, spend, pay };
}

/** The start of a JPEG that says it is this big. Enough for the server; not a real picture. */
export function jpeg(width, height, extra = Buffer.alloc(0)) {
  const frame = Buffer.from([0xff, 0xc0, 0, 11, 8, 0, 0, 0, 0, 1, 1, 0x11, 0]);
  frame.writeUInt16BE(height, 5);
  frame.writeUInt16BE(width, 7);
  const start = [
    0xff,
    0xd8,
    0xff,
    0xe0,
    0,
    16,
    ...Buffer.from('JFIF\0'),
    1,
    1,
    0,
    0,
    1,
    0,
    1,
    0,
    0,
  ];
  return Buffer.concat([Buffer.from(start), frame, extra]);
}
