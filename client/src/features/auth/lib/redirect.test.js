import { describe, expect, test } from 'vitest';
import { safeRedirect } from './redirect.js';

describe('safeRedirect', () => {
  test('keeps paths inside Splitzy', () => {
    expect(safeRedirect('/app/groups/abc?tab=balances')).toBe('/app/groups/abc?tab=balances');
  });
  test('falls back for missing or outside links', () => {
    expect(safeRedirect(null)).toBe('/app');
    expect(safeRedirect('https://evil.example')).toBe('/app');
    expect(safeRedirect('//evil.example')).toBe('/app');
    expect(safeRedirect('/\\evil.example')).toBe('/app');
    expect(safeRedirect('javascript:alert(1)')).toBe('/app');
  });
  test('does not loop back to login or signup', () => {
    expect(safeRedirect('/login')).toBe('/app');
    expect(safeRedirect('/signup?x=1')).toBe('/app');
  });
});
