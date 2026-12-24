import request from 'supertest';
import { createApp } from '../app.js';
import { hashToken } from '../lib/tokens.js';
import { PendingSignup, codeFor } from '../modules/auth/pendingSignup.model.js';

const app = createApp();
const AUTH = '/api/v1/auth';

/** What the email would say, for the signup this answer started. */
export async function codeFrom(res) {
  const cookie = res.headers['set-cookie'].find((c) => c.startsWith('signup_token='));
  const token = cookie.split(';')[0].split('=')[1];
  return codeFor(await PendingSignup.findOne({ tokenHash: hashToken(token) }));
}

/** Both steps of signing up: the form and the emailed code. The answer has the new user. */
export async function signUpWith(agent, body) {
  const started = await agent.post(`${AUTH}/signup`).send(body).expect(201);
  return agent
    .post(`${AUTH}/signup/verify`)
    .send({ code: await codeFrom(started) })
    .expect(201);
}

/** Someone with an account, not logged in here. */
export const hasAccount = (body) => signUpWith(request.agent(app), body);
