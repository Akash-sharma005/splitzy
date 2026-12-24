import { useEffect, useRef, useState } from 'react';
import { Button } from '../../../components/ui/Button.jsx';
import { Icon } from '../../../components/ui/Icon.jsx';
import { rupees } from '../../../lib/money.js';
import { authErrorMessage, fieldErrors } from '../../auth/lib/errors.js';
import { Faces } from '../../groups/components/Faces.jsx';
import { useSaveExpense } from '../hooks.js';
import { CATEGORY_INFO, guessCategory } from '../lib/categories.js';
import {
  SPLIT_LABELS,
  cleanAmount,
  readExpenseForm,
  withToggled,
  workOut,
} from '../lib/expenseForm.js';
import { nameOf } from '../lib/words.js';
import { CategoryIcon } from './CategoryIcon.jsx';
import { DayField } from './DayField.jsx';

/**
 * Amount, what for, who paid and who shares it. `form` lives in the parent, because the island
 * and the split step show it too. `expenseId` is set when editing one.
 */
export function ExpenseForm({
  groupId,
  people,
  myId,
  form,
  onChange,
  expenseId,
  onSplit,
  onSaved,
  onReload,
}) {
  const save = useSaveExpense(groupId);
  const [checked, setChecked] = useState({});
  const [choosing, setChoosing] = useState(false);
  const errors = { ...fieldErrors(save.error), ...checked };
  const { shares, note } = workOut(form, people);
  const many = people.length > 4;
  const amount = useRef(null);

  // With a mouse and keyboard, start typing right away. On a phone the keyboard would jump up
  // over the form. (Waits a frame, because the pop-up takes the focus as it opens.)
  useEffect(() => {
    if (form.amount || !matchMedia('(hover: hover)').matches) return undefined;
    const frame = requestAnimationFrame(() => amount.current?.focus());
    return () => cancelAnimationFrame(frame);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when the form opens
  }, []);

  const set = (next) => {
    onChange(next);
    setChecked({});
    if (save.error) save.reset();
  };
  const submit = (e) => {
    e.preventDefault();
    if (save.isPending) return;
    const { body, errors: found } = readExpenseForm(form, people);
    setChecked(found ?? {});
    if (body) save.mutate({ expenseId, body }, { onSuccess: onSaved });
  };
  const problem =
    errors.amountPaise ||
    errors.description ||
    errors.splits ||
    errors.paidBy ||
    errors.date ||
    (save.error && authErrorMessage(save.error));
  const outOfDate = save.error?.code === 'VERSION_CONFLICT';

  return (
    <form className="gr-side" onSubmit={submit} noValidate>
      <label className="ex-amount">
        <span aria-hidden="true">₹</span>
        <input
          ref={amount}
          inputMode="decimal"
          autoComplete="off"
          placeholder="0"
          aria-label="Amount in rupees"
          aria-invalid={Boolean(errors.amountPaise)}
          value={form.amount}
          onChange={(e) => set({ ...form, amount: cleanAmount(e.target.value) })}
        />
      </label>

      <div className="ex-what">
        <button
          type="button"
          aria-label={`Category: ${CATEGORY_INFO[form.category].label}. Change it`}
          aria-expanded={choosing}
          onClick={() => setChoosing(!choosing)}
        >
          <CategoryIcon category={form.category} size={44} />
        </button>
        <input
          placeholder="What was it for?"
          aria-label="What was it for?"
          aria-invalid={Boolean(errors.description)}
          autoComplete="off"
          maxLength={140}
          value={form.what}
          onChange={(e) => {
            const what = e.target.value;
            set({ ...form, what, ...(!form.picked && { category: guessCategory(what) }) });
          }}
        />
        <DayField value={form.date} onChange={(date) => set({ ...form, date })} />
        {choosing && (
          <div className="ex-cats" role="group" aria-label="Category">
            {Object.entries(CATEGORY_INFO).map(([id, { label }]) => (
              <button
                key={id}
                type="button"
                aria-pressed={form.category === id}
                onClick={() => {
                  set({ ...form, category: id, picked: true });
                  setChoosing(false);
                }}
              >
                <CategoryIcon category={id} size={42} />
                {label}
              </button>
            ))}
          </div>
        )}
      </div>

      <fieldset className="ex-group">
        <legend>Who paid?</legend>
        <div className={`ex-faces ${many ? 'many' : ''}`}>
          {people.map((p, i) => (
            <label key={p.id} className="ex-payer">
              <input
                type="radio"
                name="paidBy"
                checked={form.paidBy === p.id}
                onChange={() => set({ ...form, paidBy: p.id })}
              />
              <Faces people={[p]} start={i} size={46} />
              <b>{nameOf(p, myId, people)}</b>
              {form.paidBy === p.id && <em aria-hidden="true">₹</em>}
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="ex-group">
        <legend>Split between</legend>
        <button type="button" className={`ex-how ${note ? 'neg' : ''}`} onClick={onSplit}>
          {note || SPLIT_LABELS.find(([id]) => id === form.splitType)[1]}
          <Icon name="next" size={15} />
        </button>
        <div className={`ex-faces ${many ? 'many' : ''}`}>
          {people.map((p, i) => {
            const isIn = form.included.includes(p.id);
            return (
              <label key={p.id} className="ex-sharer">
                <input
                  type="checkbox"
                  aria-label={nameOf(p, myId, people)}
                  checked={isIn}
                  onChange={() => set(withToggled(form, p.id, people))}
                />
                <Faces people={[p]} start={i} size={46} />
                {isIn && (
                  <u aria-hidden="true">
                    <Icon name="check" size={13} />
                  </u>
                )}
                {many && <small>{nameOf(p, myId, people)}</small>}
                <b>{isIn ? rupees(shares[p.id] ?? 0) : 'Not in'}</b>
              </label>
            );
          })}
        </div>
      </fieldset>

      {problem && (
        <p className="gr-error" role="alert">
          {problem}{' '}
          {outOfDate && (
            <button type="button" className="ex-link" onClick={onReload}>
              Load the new one
            </button>
          )}
        </p>
      )}
      <Button type="submit" loading={save.isPending}>
        {expenseId ? 'Save changes' : 'Add expense'}
      </Button>
    </form>
  );
}
