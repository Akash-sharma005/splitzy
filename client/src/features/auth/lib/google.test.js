import { expect, test } from 'vitest';
import { googleAddress, googleMessage, isInsideAnotherApp } from './google.js';

test('says why Google login did not work, and nothing when someone changed their mind', () => {
  expect(googleMessage('password')).toMatch(/log in with your password/);
  expect(googleMessage('failed')).toMatch(/try again/);
  expect(googleMessage('constructor')).toMatch(/try again/);
  expect(googleMessage('cancelled')).toBeNull();
  expect(googleMessage(null)).toBeNull();
});

test('takes the invite link along', () => {
  expect(googleAddress('signup', '/invite/abc?x=1')).toBe(
    '/api/v1/auth/google?from=signup&redirect=%2Finvite%2Fabc%3Fx%3D1',
  );
  expect(googleAddress('login', null)).toBe('/api/v1/auth/google?from=login');
});

test('knows the browsers inside other apps', () => {
  const phone = 'Mozilla/5.0 (Linux; Android 15; Pixel 8) AppleWebKit/537.36 Chrome/140.0 Mobile';
  expect(isInsideAnotherApp(phone)).toBe(false);
  expect(isInsideAnotherApp(phone.replace('Pixel 8', 'Pixel 8; wv'))).toBe(true);
  expect(isInsideAnotherApp('Mozilla/5.0 (iPhone) Mobile/15E148 [LinkedInApp]')).toBe(true);
});
