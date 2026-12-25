import { describe, expect, it } from 'vitest';
import { TYPES } from './groupTypes.js';
import { longestWord } from './longestWord.js';
import { dashboardIslands, namesText, newcomers } from './people.js';

describe('namesText', () => {
  it('reads naturally for any number of people', () => {
    expect(namesText(['Akash'])).toBe('Akash');
    expect(namesText(['Akash', 'Priya'])).toBe('Akash and Priya');
    expect(namesText(['Akash', 'Priya', 'Rohit'])).toBe('Akash, Priya and Rohit');
    expect(namesText(['Akash', 'Priya', 'Rohit', 'Meera'], 4)).toBe('Akash, Priya and 2 others');
    expect(namesText(['A', 'B', 'C', 'D', 'E'], 50)).toBe('A, B and 48 others');
  });
});

describe('newcomers', () => {
  it('finds who joined, but not me', () => {
    const before = [{ id: 'a' }];
    expect(newcomers(before, [{ id: 'a' }, { id: 'b' }, { id: 'me' }], 'me')).toEqual([
      { id: 'b' },
    ]);
  });
});

describe('dashboardIslands', () => {
  const kinds = (groups) => dashboardIslands(groups, TYPES).map((i) => i.kind);
  it('shows the three kinds to someone without groups', () => {
    expect(kinds([])).toEqual(['trip', 'flat', 'food']);
  });
  it('puts my groups first, then kinds I have not used', () => {
    const list = dashboardIslands([{ id: '1', type: 'flat', name: 'Flat 302' }], TYPES);
    expect(list.map((i) => i.label)).toEqual(['Flat 302', 'Trip', 'Food']);
    expect(list[0].to).toBe('/app/groups/1');
    expect(list[1].to).toBe('?new=trip');
  });
  it('handles same-kind groups and more than three', () => {
    const g = (id) => ({ id, type: 'trip', name: id });
    expect(kinds([g('1'), g('2')])).toEqual(['trip', 'trip', 'flat']);
    expect(dashboardIslands([1, 2, 3, 4].map(g), TYPES)).toHaveLength(3);
    expect(kinds([{ id: '1', type: 'normal', name: 'Old' }])[0]).toBe('trip');
  });
});

describe('longestWord', () => {
  it('counts the letters of the longest word', () => {
    expect(longestWord('Rameshwaram')).toBe(11);
    expect(longestWord('Flat 402 Koramangala')).toBe(11);
  });
});
