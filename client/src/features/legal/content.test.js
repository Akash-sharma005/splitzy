import { expect, test } from 'vitest';
import { PRIVACY, TERMS } from './content.js';

// Akash wants no contact on these pages, so they must not tell people to write to us either.
test('no address, and no promise that needs one', () => {
  expect(JSON.stringify([PRIVACY, TERMS])).not.toMatch(
    /\S+@\S+|https?:|write to us|email us|ask us/i,
  );
});
