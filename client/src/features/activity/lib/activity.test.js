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

  test('says what changed about a group', () => {
    const say = (entry) => {
      const { who, did, what, end } = sayActivity({ actor, group, ...entry }, 'me');
      return [who, did, what, end].filter(Boolean).join(' ');
    };
    const person = { id: 'r', name: 'Rohit Rao' };
    const role = (to) => say({ action: 'member_role_changed', person, role: to });
    expect(role('admin')).toBe('Priya made Rohit an admin');
    expect(role('member')).toBe('Priya removed Rohit as an admin');
    expect(say({ action: 'member_removed', person })).toBe('Priya removed Rohit');
    expect(say({ action: 'member_left' })).toBe('Priya left Goa Trip');
    expect(say({ action: 'group_updated', changed: ['name', 'budgetPaise'] })).toBe(
      'Priya renamed Goa Trip',
    );
    expect(say({ action: 'group_updated', changed: ['budgetPaise'] })).toBe(
      'Priya changed the budget of Goa Trip',
    );
  });

  test('opens the expense, or the group', () => {
    expect(activityLink({ group, expense: { id: 'e' } })).toBe('/app/groups/g?expense=e');
    expect(activityLink({ group })).toBe('/app/groups/g');
  });
});
