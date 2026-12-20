import { describe, expect, test } from 'vitest';
import { inviteTokenFrom } from './invite.js';

describe('inviteTokenFrom', () => {
  test('reads the token from a full link', () => {
    expect(inviteTokenFrom('https://splitzy.app/invite/Ab12_cd-34XY')).toBe('Ab12_cd-34XY');
    expect(inviteTokenFrom(' http://localhost:5173/invite/Ab12cd34XY/?ref=wa ')).toBe('Ab12cd34XY');
  });
  test('accepts a bare token', () => {
    expect(inviteTokenFrom('Ab12cd34XY')).toBe('Ab12cd34XY');
  });
  test('rejects anything else', () => {
    expect(inviteTokenFrom('')).toBeNull();
    expect(inviteTokenFrom('hello there')).toBeNull();
    expect(inviteTokenFrom('https://evil.example/login')).toBeNull();
  });
});
