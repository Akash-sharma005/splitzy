import { expect, test } from 'vitest';
import { blockingError } from './errors.js';

test('a refresh that failed keeps what is open, unless it is gone', () => {
  const dropped = { status: 0 };
  expect(blockingError({ data: { id: 'a' }, error: dropped })).toBeNull();
  expect(blockingError({ data: undefined, error: dropped })).toBe(dropped);
  expect(blockingError({ data: { id: 'a' }, error: { status: 404 } })).toEqual({ status: 404 });
  expect(blockingError({ data: undefined, error: null })).toBeNull();
});
