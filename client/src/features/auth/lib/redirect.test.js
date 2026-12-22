import { describe, expect, test } from 'vitest';
import { isDashboardLink, leaveAuthPageTo, safeRedirect } from './redirect.js';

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

describe('leaveAuthPageTo', () => {
  const go = (o) => leaveAuthPageTo({ pathname: '/login', redirect: null, ...o });

  test('after logging in or signing up, people go on to the app', () => {
    expect(go({ justEntered: true, openedDirectly: true })).toBe('/app');
    expect(go({ justEntered: true, pathname: '/signup' })).toBe('/welcome');
    expect(go({ justEntered: true, pathname: '/signup', redirect: '/invite/x' })).toBe('/invite/x');
  });
  test('a shared link opened while logged in shows the homepage', () => {
    expect(go({ openedDirectly: true })).toBe('/');
    expect(go({ openedDirectly: true, pathname: '/signup' })).toBe('/');
    expect(go({ openedDirectly: true, redirect: '/app' })).toBe('/');
    expect(go({ openedDirectly: true, redirect: 'https://evil.example' })).toBe('/');
  });
  test('invites still work for people who are logged in', () => {
    expect(go({ openedDirectly: true, redirect: '/invite/x' })).toBe('/invite/x');
  });
  test('coming from a Splitzy page goes to the dashboard', () => {
    expect(go({ pathname: '/signup' })).toBe('/app');
  });
});

test('isDashboardLink', () => {
  expect(['/app', '/app/groups', '/app?x=1'].every(isDashboardLink)).toBe(true);
  expect([null, '/', '/apple', '/invite/x'].some(isDashboardLink)).toBe(false);
});
