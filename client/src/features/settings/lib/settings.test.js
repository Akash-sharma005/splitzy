import { describe, expect, test } from 'vitest';
import { lastActive } from './devices.js';
import { placePhoto } from './photo.js';

const at = (view) => placePhoto({ naturalWidth: 800, naturalHeight: 400 }, 200, view);

describe('placing a photo in the circle', () => {
  test('covers the square and starts in the middle', () => {
    expect(at({ zoom: 1, x: 0, y: 0 })).toMatchObject({ width: 400, height: 200, left: -100 });
  });
  test('never moves past its own edge', () => {
    expect(at({ zoom: 1, x: 9, y: 9 })).toMatchObject({ left: 0, top: 0, dx: 100, dy: 0 });
    expect(at({ zoom: 2, x: -9, y: -9 })).toMatchObject({ left: -600, top: -200 });
  });
});

test('last active, in words', () => {
  const now = Date.parse('2026-12-23T12:00:00Z');
  const ago = (minutes) => lastActive(new Date(now - minutes * 60_000), now);
  expect([3, 25, 60, 150, 1500, 6000].map(ago)).toEqual([
    'Active now',
    'Active 25 minutes ago',
    'Active 1 hour ago',
    'Active 2 hours ago',
    'Active 1 day ago',
    'Active 4 days ago',
  ]);
});
