import { describe, expect, it } from 'vitest';
import { cantDelete, formOf, heldBack, nextAdmin, readManageForm } from './manage.js';

const pending = { status: 'pending', from: { id: 'a' }, to: { id: 'b' } };

describe('changing the name and budget', () => {
  it('starts with how it is now, and saves the same thing', () => {
    const trip = { type: 'trip', name: 'Goa', budgetPaise: 4000050 };
    expect(readManageForm(formOf(trip))).toEqual({ body: { name: 'Goa', budgetPaise: 4000050 } });
  });
  it('an empty budget takes it away; a flat never sends one', () => {
    expect(readManageForm({ type: 'trip', name: 'Goa', budget: ' ' }).body.budgetPaise).toBe(null);
    expect(readManageForm({ type: 'flat', name: ' 302 ', budget: '' }).body).toEqual({
      name: '302',
    });
  });
  it('says what is wrong', () => {
    const { errors } = readManageForm({ type: 'trip', name: ' ', budget: 'lots' });
    expect(Object.keys(errors)).toEqual(['name', 'budgetPaise']);
  });
});

describe('leaving and deleting', () => {
  const money = { balances: { a: -300, b: 300, c: 0 } };
  it('waits until the money is settled', () => {
    expect(heldBack('a', { money })).toBe('owes');
    expect(heldBack('b', { money })).toBe('gets');
    expect(heldBack('c', { money })).toBe(null);
    expect(cantDelete({ money })).toBe('open');
  });
  it('waits for a payment without an answer', () => {
    const settled = { money: { balances: { a: 0, b: 0 } } };
    expect(heldBack('b', { ...settled, payments: [pending] })).toBe('waiting');
    expect(heldBack('c', { ...settled, payments: [pending] })).toBe(null);
    expect(cantDelete({ ...settled, payments: [pending] })).toBe('waiting');
    const done = [{ ...pending, status: 'confirmed' }];
    expect(cantDelete({ ...settled, payments: done })).toBe(null);
  });
  it('knows who becomes the admin', () => {
    const member = (id, joinedAt, role = 'member') => ({ id, joinedAt, role });
    const group = {
      myRole: 'admin',
      members: [
        member('me', '2026-01-01', 'admin'),
        member('late', '2026-03-01'),
        member('early', '2026-02-01'),
      ],
    };
    expect(nextAdmin(group, 'me').id).toBe('early');
    group.members[1].role = 'admin';
    expect(nextAdmin(group, 'me')).toBeUndefined();
  });
});
