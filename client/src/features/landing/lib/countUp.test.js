import { describe, expect, it } from 'vitest';
import { splitCount } from './countUp.js';

describe('splitCount', () => {
  it('splits the first number out of the text', () => {
    expect(splitCount('4 split modes')).toEqual({ before: '', value: 4, after: ' split modes' });
    expect(splitCount('₹0 fees')).toEqual({ before: '₹', value: 0, after: ' fees' });
    expect(splitCount('2-step confirm')).toEqual({ before: '', value: 2, after: '-step confirm' });
  });
  it('returns null without a number', () => {
    expect(splitCount('Zero fees')).toBeNull();
  });
});
