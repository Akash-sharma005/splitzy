import { describe, expect, test } from 'vitest';
import { STRENGTH_LABELS, scorePassword } from './password.js';

describe('scorePassword', () => {
  test('under 8 characters scores 0', () => {
    expect(scorePassword('')).toBe(0);
    expect(scorePassword('Ab1!xyz')).toBe(0);
  });
  test('8 plain letters is weak', () => {
    expect(scorePassword('abcdefgh')).toBe(1);
  });
  test('common passwords stay weak', () => {
    expect(scorePassword('Password123'.toLowerCase())).toBe(1);
    expect(scorePassword('12345678')).toBe(1);
  });
  test('each rule adds a point, capped at 4', () => {
    expect(scorePassword('abcdefgh1')).toBe(2);
    expect(scorePassword('Abcdefgh1')).toBe(3);
    expect(scorePassword('Abcdefgh1!')).toBe(4);
    expect(scorePassword('Abcdefghijkl1!')).toBe(4);
  });
  test('there is a label for every score', () => {
    expect(STRENGTH_LABELS).toHaveLength(5);
  });
});
