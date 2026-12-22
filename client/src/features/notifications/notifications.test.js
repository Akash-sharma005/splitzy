import { expect, it } from 'vitest';
import { timeAgo } from './lib.js';

it('timeAgo', () => {
  const now = new Date(2026, 11, 22, 10, 0);
  const at = (...d) => timeAgo(new Date(2026, 11, ...d), now);
  expect(at(22, 9, 59, 30)).toBe('Just now');
  expect(at(22, 9, 15)).toBe('45 min ago');
  expect(at(22, 7, 0)).toBe('3 h ago');
  expect(at(21, 23, 0)).toBe('Yesterday');
  expect(at(12, 9, 0)).toBe('12 Dec');
});
