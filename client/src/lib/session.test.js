import { QueryClient } from '@tanstack/react-query';
import { expect, test } from 'vitest';
import { forgetData, onApiError } from './queryClient.js';
import { qk } from './queryKeys.js';

const filled = () => {
  const qc = new QueryClient();
  qc.setQueryData(qk.me, { id: 'a' });
  qc.setQueryData(qk.groups, ['Goa Trip']);
  qc.setQueryData(qk.summary, { netPaise: 5 });
  return qc;
};

test('logging in as someone else starts without the last person’s groups and money', () => {
  const qc = filled();
  forgetData(qc);
  expect(qc.getQueryData(qk.groups)).toBeUndefined();
  expect(qc.getQueryData(qk.summary)).toBeUndefined();
  expect(qc.getQueryData(qk.me)).toEqual({ id: 'a' });
});

test('a device that was logged out elsewhere shows that, other errors change nothing', () => {
  const qc = filled();
  onApiError({ status: 500 }, qc);
  expect(qc.getQueryData(qk.groups)).toEqual(['Goa Trip']);
  onApiError({ status: 401 }, qc);
  expect(qc.getQueryData(qk.me)).toBeNull();
  expect(qc.getQueryData(qk.groups)).toBeUndefined();
});
