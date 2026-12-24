import { describe, expect, it } from 'vitest';
import { firstName, shortName } from './names.js';
import { newId } from './newId.js';

describe('names', () => {
  it('uses the first word, or a friendly fallback', () => {
    expect(firstName('  Priya  Nair ')).toBe('Priya');
    expect(firstName('')).toBe('there');
    expect(firstName(undefined)).toBe('there');
  });

  it('uses the whole name only when two people share a first name', () => {
    const [sharma, singh, priya] = ['Rahul Sharma', 'rahul Singh', 'Priya Nair'].map((name) => ({
      id: name,
      name,
    }));
    const all = [sharma, singh, priya];
    expect(all.map((p) => shortName(p, all))).toEqual(['Rahul Sharma', 'rahul Singh', 'Priya']);
    expect(shortName(sharma, [sharma, priya])).toBe('Rahul');
    expect(shortName(sharma)).toBe('Rahul');
  });
});

describe('newId', () => {
  it('looks like a MongoDB id and is never the same', () => {
    const ids = Array.from({ length: 100 }, newId);
    expect(ids.every((id) => /^[0-9a-f]{24}$/.test(id))).toBe(true);
    expect(new Set(ids).size).toBe(100);
  });
});
