import { describe, expect, it } from 'vitest';
import { activeNav } from './nav.js';

describe('activeNav', () => {
  it('matches the dashboard only on /app itself', () => {
    expect(activeNav('/app')).toBe(0);
    expect(activeNav('/app/')).toBe(0);
    expect(activeNav('/app/profile')).toBe(-1);
  });
  it('keeps a section active on its inner pages', () => {
    expect(activeNav('/app/groups')).toBe(1);
    expect(activeNav('/app/groups/abc/settings')).toBe(1);
    expect(activeNav('/app/friends/123')).toBe(2);
  });
  it('does not match look-alike paths', () => {
    expect(activeNav('/app/groupsX')).toBe(-1);
  });
});
