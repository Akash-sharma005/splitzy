import { describe, expect, it } from 'vitest';
import { CATEGORIES } from '@splitzy/shared';
import { CATEGORY_INFO, guessCategory } from './categories.js';
import { dayLabel, fromDateInput, groupByDay, toDateInput } from './dates.js';
import {
  blankForm,
  cleanAmount,
  formFrom,
  peopleFor,
  readExpenseForm,
  withShares,
  withSplitType,
  withToggled,
  workOut,
} from './expenseForm.js';
import { historyLine, myPart } from './words.js';

const people = ['Akash S', 'Priya', 'Rohit'].map((name) => ({ id: name[0].toLowerCase(), name }));
const form = (over) => ({ ...blankForm(people, 'a'), what: 'Dinner', amount: '1,000', ...over });
const sum = (shares) => Object.values(shares).reduce((a, b) => a + b, 0);

describe('categories', () => {
  it('has one for each category the server knows', () => {
    expect(Object.keys(CATEGORY_INFO).sort()).toEqual([...CATEGORIES].sort());
  });
  it('guesses from the words', () => {
    expect(guessCategory('Dinner at Baga')).toBe('food');
    expect(guessCategory('Scooter rent')).toBe('travel');
    expect(guessCategory('October rent')).toBe('rent');
    expect(guessCategory('Theatre')).toBe('other'); // "tea" inside a word doesn't count
  });
});

describe('typing an amount', () => {
  it('keeps digits, commas and two decimals', () => {
    expect(cleanAmount('₹ 2,400')).toBe('2,400');
    expect(cleanAmount('12.345')).toBe('12.34');
    expect(cleanAmount('1.2.3')).toBe('1.23');
    expect(cleanAmount('-5abc')).toBe('5');
    expect(cleanAmount('.')).toBe('.');
    expect(cleanAmount('9'.repeat(30))).toHaveLength(11);
  });
  it('never breaks on half-typed text', () => {
    for (const amount of ['', '.', '1.', ',']) {
      const f = { values: { a: amount, p: amount }, amount };
      expect(workOut(form({ ...f, splitType: 'exact' }), people)).toBeTruthy();
      expect(workOut(form({ ...f, splitType: 'percent' }), people)).toBeTruthy();
      expect(workOut(form({ amount }), people).ready).toBe(amount === '1.');
    }
  });
});

describe('splitting', () => {
  it('is equal to start with, and adds up to the paisa', () => {
    const { shares, ready } = workOut(form(), people);
    expect(shares).toEqual({ a: 33334, p: 33333, r: 33333 });
    expect(ready).toBe(true);
  });
  it('taking someone out shares it between the rest, but never leaves nobody', () => {
    let f = withToggled(form(), 'r', people);
    expect(workOut(f, people).shares).toEqual({ a: 50000, p: 50000 });
    f = withToggled(withToggled(f, 'p', people), 'a', people);
    expect(f.included).toEqual(['a']);
  });
  it('switching to amounts or percent starts from an even split that adds up', () => {
    for (const type of ['exact', 'percent', 'shares']) {
      const w = workOut(withSplitType(form(), type, people), people);
      expect(w.ready).toBe(true);
      expect(sum(w.shares)).toBe(100000);
    }
  });
  it('says what is left, and blocks saving until it adds up', () => {
    const f = withSplitType(form(), 'exact', people);
    const short = { ...f, values: { a: '500', p: '200', r: '' } };
    expect(workOut(short, people).note).toBe('₹300 left');
    expect(readExpenseForm(short, people).errors.splits).toContain('₹300 left');
    expect(workOut({ ...f, values: { a: '1,000.50' } }, people).note).toBe('₹0.50 too much');
    const pc = { ...withSplitType(form(), 'percent', people), values: { a: '50', p: '33.33' } };
    expect(workOut(pc, people).note).toBe('16.67% left');
  });
  it('changing the total after typing amounts asks to fix the split', () => {
    const f = { ...withSplitType(form(), 'exact', people), amount: '1,200' };
    expect(workOut(f, people).note).toBe('₹200 left');
  });
  it('shares go up and down but not below zero', () => {
    let f = withShares(withSplitType(form(), 'shares', people), 'a', 1);
    expect(workOut(f, people).shares).toEqual({ a: 50000, p: 25000, r: 25000 });
    f = withShares(withShares(withShares(f, 'a', -1), 'a', -1), 'a', -1);
    expect(f.values.a).toBe('0');
  });
});

describe('sending', () => {
  it('sends whole paise and only the people in it', () => {
    const { body } = readExpenseForm(withToggled(form({ what: ' Dinner ' }), 'r', people), people);
    expect(body).toMatchObject({
      description: 'Dinner',
      amountPaise: 100000,
      paidBy: 'a',
      splitType: 'equal',
      splits: [{ user: 'a' }, { user: 'p' }],
    });
  });
  it('explains what is missing', () => {
    const { errors } = readExpenseForm(form({ what: ' ', amount: '' }), people);
    expect(Object.keys(errors).sort()).toEqual(['amountPaise', 'description']);
    expect(
      readExpenseForm(form({ amount: '99999999999' }), people).errors.amountPaise,
    ).toBeTruthy();
  });
  it('opening a saved expense and saving it again sends the same thing', () => {
    const user = (id) => people.find((p) => p.id === id);
    const cases = [
      ['equal', [{}, {}]],
      ['exact', [{ amountPaise: 60050 }, { amountPaise: 39950 }]],
      ['percent', [{ percent: 33.33 }, { percent: 66.67 }]],
      ['shares', [{ shares: 2 }, { shares: 1 }]],
    ];
    for (const [splitType, values] of cases) {
      const saved = {
        description: 'Dinner',
        category: 'food',
        date: fromDateInput('2026-12-20'),
        amountPaise: 100000,
        paidBy: user('p'),
        splitType,
        splits: values.map((v, i) => ({ amountPaise: 50000, ...v, user: people[i] })),
      };
      const { body } = readExpenseForm(formFrom(saved), people);
      expect(body.splits).toEqual(values.map((v, i) => ({ user: people[i].id, ...v })));
      expect(body.date).toBe(saved.date);
    }
  });
  it('keeps people who left the group in their old expense', () => {
    const left = { id: 'm', name: 'Meera' };
    const old = { paidBy: left, splits: [{ user: left }, { user: people[0] }] };
    expect(peopleFor(people, old).map((p) => p.id)).toEqual(['a', 'p', 'r', 'm']);
  });
});

describe('days', () => {
  const now = new Date(2026, 11, 22, 9);
  it('names them', () => {
    expect(dayLabel(new Date(2026, 11, 22), now)).toBe('Today');
    expect(dayLabel(new Date(2026, 11, 21, 23), now)).toBe('Yesterday');
    expect(dayLabel(new Date(2026, 11, 3), now)).toBe('3 Dec');
    expect(dayLabel(new Date(2025, 11, 3), now)).toBe('3 Dec 2025');
  });
  it('keeps the picked day', () => {
    expect(toDateInput(new Date(fromDateInput('2026-03-01')))).toBe('2026-03-01');
  });
  it('groups the list', () => {
    const on = (d) => ({ date: new Date(2026, 11, d, 12) });
    expect(groupByDay([on(22), on(22), on(20)], now).map((g) => g.items.length)).toEqual([2, 1]);
  });
});

describe('words', () => {
  const e = {
    amountPaise: 90000,
    paidBy: people[0],
    splits: [
      { user: people[0], amountPaise: 30000 },
      { user: people[1], amountPaise: 60000 },
    ],
  };
  it('knows what I lent or borrowed', () => {
    expect(myPart(e, 'a')).toBe(60000);
    expect(myPart(e, 'p')).toBe(-60000);
    expect(myPart(e, 'r')).toBeNull();
  });
  it('tells the history in plain words', () => {
    const line = (action, changes = []) =>
      historyLine({ action, changes, actor: people[1] }, people, 'a');
    expect(line('expense_created')).toBe('Priya added this');
    expect(
      line('expense_edited', [
        { field: 'amountPaise', oldValue: 90000, newValue: 100000 },
        { field: 'splits' },
      ]),
    ).toBe('Priya changed the amount from ₹900 to ₹1,000');
    expect(line('expense_edited', [{ field: 'paidBy', oldValue: 'p', newValue: 'a' }])).toBe(
      'Priya changed who paid from Priya to you',
    );
    expect(line('expense_edited', [{ field: 'splits' }])).toBe('Priya changed the split');
  });
});

it('a day typed wrong is caught before it is sent', () => {
  const people = [{ id: 'a', name: 'Akash' }];
  const form = { ...blankForm(people, 'a'), what: 'Chai', amount: '10' };
  for (const date of ['0026-12-20', '9999-01-01']) {
    expect(readExpenseForm({ ...form, date }, people).errors.date).toBe('Pick a day up to today');
  }
  expect(readExpenseForm(form, people).body).toBeTruthy();
});
