import request from 'supertest';
import { createApp } from '../../app.js';
import { startTestDb, stopTestDb, clearTestDb } from '../../test/db.js';
import { jpeg as smallJpeg } from '../../test/helpers.js';
import { deviceName, isPhone } from '../auth/deviceName.js';
import { Photo } from './photo.model.js';
import { signUpWith } from '../../test/signup.js';

const app = createApp();
const API = '/api/v1';
const MAC =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36';
const PHONE =
  'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36';
const jpeg = (fill, size = 2000) => smallJpeg(320, 320, Buffer.alloc(size, fill));

beforeAll(startTestDb);
afterEach(clearTestDb);
afterAll(stopTestDb);

const account = { email: 'asha@example.com', password: 'correct-horse' };
async function signUp(over = {}) {
  const agent = request.agent(app).set('User-Agent', MAC);
  await signUpWith(agent, { name: 'Asha', ...account, ...over });
  return agent;
}
const me = async (agent) => (await agent.get(`${API}/auth/me`).expect(200)).body.data.user;
const upload = (agent, data) =>
  agent.put(`${API}/users/me/photo`).attach('photo', data, { filename: 'me.jpg' });

describe('profile photo', () => {
  test('is saved, shown, replaced and removed', async () => {
    const asha = await signUp();
    const first = (await upload(asha, jpeg(1)).expect(200)).body.data.user;
    expect(first.avatarUrl).toMatch(/^\/api\/v1\/photos\/[\w-]{32}$/);
    expect((await me(asha)).avatarUrl).toBe(first.avatarUrl);

    const shown = await request(app).get(first.avatarUrl).expect(200);
    expect(shown.headers['content-type']).toBe('image/jpeg');
    expect(shown.headers['x-content-type-options']).toBe('nosniff');
    expect(Buffer.compare(shown.body, jpeg(1))).toBe(0);

    const second = (await upload(asha, jpeg(2)).expect(200)).body.data.user;
    expect(second.avatarUrl).not.toBe(first.avatarUrl);
    await request(app).get(first.avatarUrl).expect(404);
    expect(await Photo.countDocuments()).toBe(1);

    const gone = (await asha.delete(`${API}/users/me/photo`).expect(200)).body.data.user;
    expect(gone.avatarUrl).toBeUndefined();
    await request(app).get(second.avatarUrl).expect(404);
    expect(await Photo.countDocuments()).toBe(0);
  });

  test('refuses other files, big files and people who are not logged in', async () => {
    const asha = await signUp();
    const html = await upload(asha, Buffer.from('<script>alert(1)</script>')).expect(400);
    expect(html.body.error.code).toBe('INVALID_PHOTO');
    await asha.put(`${API}/users/me/photo`).expect(400);
    await upload(asha, jpeg(1, 400 * 1024)).expect(400);
    await request(app).put(`${API}/users/me/photo`).expect(401);
    await request(app).delete(`${API}/users/me/photo`).expect(401);
    expect(await Photo.countDocuments()).toBe(0);
  });

  test('one person never changes the photo of another', async () => {
    const asha = await signUp();
    const ravi = await signUp({ email: 'ravi@example.com' });
    const { avatarUrl } = (await upload(asha, jpeg(1))).body.data.user;
    await upload(ravi, jpeg(2)).expect(200);
    await ravi.delete(`${API}/users/me/photo`).expect(200);
    await request(app).get(avatarUrl).expect(200);
    // The address can only be set by uploading a photo.
    await ravi.patch(`${API}/users/me`).send({ avatarUrl: 'https://example.com/a.jpg' });
    expect((await me(ravi)).avatarUrl).toBeUndefined();
  });
});

describe('details', () => {
  test('name and UPI ID change, a wrong UPI ID is refused', async () => {
    const asha = await signUp();
    await asha
      .patch(`${API}/users/me`)
      .send({ name: 'Asha Rao', upiId: 'asha@okaxis' })
      .expect(200);
    expect(await me(asha)).toMatchObject({ name: 'Asha Rao', upiId: 'asha@okaxis' });
    const bad = await asha.patch(`${API}/users/me`).send({ upiId: 'nope' }).expect(400);
    expect(bad.body.error.details[0].field).toBe('upiId');
  });
});

describe('devices and password', () => {
  const logIn = async (password = account.password) => {
    const agent = request.agent(app).set('User-Agent', PHONE);
    const res = await agent.post(`${API}/auth/login`).send({ ...account, password });
    return { agent, status: res.status };
  };

  test('lists my own devices, this one first', async () => {
    const mac = await signUp();
    const { agent: phone } = await logIn();
    await signUp({ email: 'ravi@example.com' });
    const { data } = (await mac.get(`${API}/auth/sessions`).expect(200)).body;
    expect(data.map((d) => [d.name, d.isPhone, d.isCurrent])).toEqual([
      ['Chrome on Mac', false, true],
      ['Chrome on Android', true, false],
    ]);
    expect(JSON.stringify(data)).not.toMatch(/Hash|Mozilla/);
    const other = (await phone.get(`${API}/auth/sessions`)).body.data;
    expect(other[0]).toMatchObject({ name: 'Chrome on Android', isCurrent: true });
    await request(app).get(`${API}/auth/sessions`).expect(401);
  });

  test('a new password keeps me logged in here and nowhere else', async () => {
    const mac = await signUp();
    const { agent: phone } = await logIn();
    const change = (body) => mac.patch(`${API}/users/me/password`).send(body);

    const wrong = await change({ currentPassword: 'nope', newPassword: 'brand-new-pass' });
    expect([wrong.status, wrong.body.error.code]).toEqual([400, 'INVALID_PASSWORD']);
    await phone.post(`${API}/auth/refresh`).expect(200);

    await change({ currentPassword: account.password, newPassword: 'brand-new-pass' }).expect(200);
    await mac.post(`${API}/auth/refresh`).expect(200);
    await phone.post(`${API}/auth/refresh`).expect(401);
    expect((await mac.get(`${API}/auth/sessions`)).body.data).toHaveLength(1);
    expect((await logIn()).status).toBe(401);
    expect((await logIn('brand-new-pass')).status).toBe(200);
  });

  test('names common browsers', () => {
    expect(deviceName(PHONE)).toBe('Chrome on Android');
    expect(deviceName('Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) Safari/604.1')).toBe(
      'Safari on iPhone',
    );
    expect(deviceName('Mozilla/5.0 (Windows NT 10.0) Chrome/143.0 Safari/537.36 Edg/143.0')).toBe(
      'Edge on Windows',
    );
    expect(deviceName()).toBe('Unknown device');
    expect(isPhone(MAC)).toBe(false);
  });
});
