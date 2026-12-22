import { describe, expect, test } from 'vitest';
import { activityLink, sayActivity } from './words.js';

const actor = { id: 'p', name: 'Priya Shah' };
const group = { id: 'g', name: 'Goa Trip' };

describe('activity', () => {
  test('says who did what', () => {
    const added = {
      action: 'expense_created',
      actor,
      group,
      expense: { id: 'e', description: 'Tea' },
    };
    expect(sayActivity(added, 'me')).toEqual({ who: 'Priya', did: 'added', what: 'Tea' });
    expect(sayActivity(added, 'p').who).toBe('You');
    const joined = { action: 'member_joined', actor, group };
    expect(sayActivity(joined, 'me')).toEqual({ who: 'Priya', did: 'joined', what: 'Goa Trip' });
    // A kind of entry added later still reads like a sentence.
    expect(sayActivity({ ...joined, action: 'something_new' }, 'me').did).toBe('updated');
  });

  test('says who paid whom', () => {
    const paid = { action: 'settlement_requested', actor, group, person: { id: 'me', name: 'Me' } };
    expect(sayActivity(paid, 'me')).toEqual({ who: 'Priya', did: 'paid', what: 'you' });
    expect(activityLink(paid)).toBe('/app/groups/g');
  });

  test('opens the expense, or the group', () => {
    expect(activityLink({ group, expense: { id: 'e' } })).toBe('/app/groups/g?expense=e');
    expect(activityLink({ group })).toBe('/app/groups/g');
  });
});
