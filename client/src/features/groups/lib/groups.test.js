import { describe, expect, it } from 'vitest';
import { readGroupForm } from './groupForm.js';
import { typeOf } from './groupTypes.js';
import { expiryText, inviteUrl, shortUrl, whatsAppUrl } from './inviteLink.js';

const form = (over) => ({ name: 'Goa Trip', type: 'trip', budget: '', ...over });

describe('readGroupForm', () => {
  it('trims the name and leaves out an empty budget', () => {
    expect(readGroupForm(form({ name: '  Goa Trip ' }))).toEqual({
      body: { name: 'Goa Trip', type: 'trip' },
    });
  });
  it('reads the budget as whole paise', () => {
    expect(readGroupForm(form({ budget: '₹ 40,000' })).body.budgetPaise).toBe(4000000);
    expect(readGroupForm(form({ budget: '0.29' })).body.budgetPaise).toBe(29);
  });
  it('ignores a budget typed before switching to another type', () => {
    expect(readGroupForm(form({ type: 'flat', budget: '500' })).body).not.toHaveProperty(
      'budgetPaise',
    );
  });
  it('explains what is wrong', () => {
    expect(readGroupForm(form({ name: '  ' })).errors.name).toBeTruthy();
    expect(readGroupForm(form({ name: 'x'.repeat(81) })).errors.name).toBeTruthy();
    for (const budget of ['abc', '0', '-5', '9'.repeat(20)]) {
      expect(readGroupForm(form({ budget })).errors.budgetPaise).toBeTruthy();
    }
  });
});

describe('typeOf', () => {
  it('falls back to a trip', () => {
    expect(typeOf('food').label).toBe('Food');
    expect(typeOf('').label).toBe('Trip');
    expect(typeOf('direct').label).toBe('Trip');
  });
});

describe('invite link', () => {
  const url = inviteUrl('abc_123', 'https://www.splitzy.space');
  it('builds, shortens and shares the address', () => {
    expect(url).toBe('https://www.splitzy.space/invite/abc_123');
    expect(shortUrl(url)).toBe('splitzy.space/invite/abc_123');
    const text = new URL(whatsAppUrl('Food & Fun #1', url)).searchParams.get('text');
    expect(text).toBe(`Join “Food & Fun #1” on Splitzy: ${url}`);
  });
  it('says how long it works', () => {
    const now = Date.parse('2026-12-22T10:00:00Z');
    expect(expiryText('2026-12-29T09:59:59Z', now)).toBe('The link works for 7 days.');
    expect(expiryText('2026-12-22T20:00:00Z', now)).toBe('The link stops working today.');
  });
});
