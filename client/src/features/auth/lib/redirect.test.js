import { describe, expect, test } from 'vitest';
import { safeRedirect } from './redirect.js';

describe('safeRedirect', () => {
  test('keeps paths inside Splitzy', () => {
    expect(safeRedirect('/groups/abc?tab=balances')).toBe('/groups/abc?tab=balances');
  });
  test('falls back for missing or outside links', () => {
    expect(safeRedirect(null)).toBe('/dashboard');
    expect(safeRedirect('https://evil.example')).toBe('/dashboard');
    expect(safeRedirect('//evil.example')).toBe('/dashboard');
    expect(safeRedirect('/\\evil.example')).toBe('/dashboard');
    expect(safeRedirect('javascript:alert(1)')).toBe('/dashboard');
  });
  test('does not loop back to login or signup', () => {
    expect(safeRedirect('/login')).toBe('/dashboard');
    expect(safeRedirect('/signup?x=1')).toBe('/dashboard');
  });
});
