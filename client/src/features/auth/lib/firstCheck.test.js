import { QueryClient } from '@tanstack/react-query';
import { expect, test } from 'vitest';
import { qk } from '../../../lib/queryKeys.js';
import { firstCheck } from './firstCheck.js';

/** A session check that is still waiting for the server. */
function waking() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const calls = [];
  const queryFn = () => new Promise((yes, no) => calls.push({ yes, no }));
  qc.fetchQuery({ queryKey: qk.me, queryFn }).catch(() => {});
  return { qc, calls };
}

test('sending a form waits for the running check, without a second call', async () => {
  const { qc, calls } = waking();
  let done = false;
  const wait = firstCheck(qc).finally(() => (done = true));
  await new Promise((r) => setTimeout(r, 20));
  expect(done).toBe(false);
  calls[0].yes({ id: 'a' });
  expect(await wait).toEqual({ id: 'a' });
  expect(calls).toHaveLength(1);
});

test('nobody logged in, or no answer at all: the form goes on', async () => {
  const guest = waking();
  const first = firstCheck(guest.qc);
  guest.calls[0].yes(null);
  expect(await first).toBeNull();

  const down = waking();
  const second = firstCheck(down.qc);
  down.calls[0].no(new Error('no answer'));
  expect(await second).toBeNull();
  expect(await firstCheck(down.qc)).toBeNull(); // nothing running: no waiting, no new call
  expect(down.calls).toHaveLength(1);
});
