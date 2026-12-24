import { SPLIT_TYPES } from '@splitzy/shared';
import { Button } from '../../../components/ui/Button.jsx';
import { Icon } from '../../../components/ui/Icon.jsx';
import { rupees } from '../../../lib/money.js';
import { Faces } from '../../groups/components/Faces.jsx';
import {
  SPLIT_LABELS,
  cleanAmount,
  withShares,
  withSplitType,
  withToggled,
  workOut,
} from '../lib/expenseForm.js';
import { nameOf } from '../lib/words.js';

/** The second step: split by equal parts, exact amounts, percent or shares. */
export function SplitEditor({ people, myId, form, onChange, onDone }) {
  const { shares, note } = workOut(form, people);
  const type = form.splitType;
  const put = (id, text) => onChange({ ...form, values: { ...form.values, [id]: text } });

  return (
    <div className="gr-side">
      <div
        className="ex-modes"
        role="radiogroup"
        aria-label="How to split"
        style={{ '--i': SPLIT_LABELS.findIndex(([id]) => id === type) }}
      >
        <i />
        {SPLIT_LABELS.map(([id, label]) => (
          <label key={id}>
            <input
              type="radio"
              name="splitType"
              checked={type === id}
              onChange={() => onChange(withSplitType(form, id, people))}
            />
            {label}
          </label>
        ))}
      </div>

      <ul className="ex-shares">
        {people.map((p, i) => {
          const isIn = form.included.includes(p.id);
          const name = nameOf(p, myId, people);
          const share = <small>{rupees(shares[p.id] ?? 0)}</small>;
          const value = form.values[p.id] ?? '';
          return (
            <li key={p.id} className={isIn ? undefined : 'out'}>
              <label className="ex-person">
                <input
                  type="checkbox"
                  checked={isIn}
                  onChange={() => onChange(withToggled(form, p.id, people))}
                />
                <Faces people={[p]} start={i} size={40} />
                {isIn && (
                  <u aria-hidden="true">
                    <Icon name="check" size={12} />
                  </u>
                )}
                <b>{name}</b>
              </label>
              {isIn && type === SPLIT_TYPES.EQUAL && <strong>{rupees(shares[p.id] ?? 0)}</strong>}
              {isIn && type === SPLIT_TYPES.EXACT && (
                <label className="ex-value">
                  ₹
                  <input
                    inputMode="decimal"
                    autoComplete="off"
                    placeholder="0"
                    aria-label={`${name}, in rupees`}
                    value={value}
                    onChange={(e) => put(p.id, cleanAmount(e.target.value))}
                  />
                </label>
              )}
              {isIn && type === SPLIT_TYPES.PERCENT && (
                <>
                  {share}
                  <label className="ex-value small">
                    <input
                      inputMode="decimal"
                      autoComplete="off"
                      placeholder="0"
                      aria-label={`${name}, in percent`}
                      value={value}
                      onChange={(e) => put(p.id, cleanAmount(e.target.value))}
                    />
                    %
                  </label>
                </>
              )}
              {isIn && type === SPLIT_TYPES.SHARES && (
                <>
                  {share}
                  <span className="ex-step" role="group" aria-label={`${name}, shares`}>
                    <button
                      type="button"
                      aria-label="One less"
                      onClick={() => onChange(withShares(form, p.id, -1))}
                    >
                      −
                    </button>
                    <b aria-live="polite">{value}</b>
                    <button
                      type="button"
                      aria-label="One more"
                      onClick={() => onChange(withShares(form, p.id, 1))}
                    >
                      +
                    </button>
                  </span>
                </>
              )}
            </li>
          );
        })}
      </ul>

      <div className="ex-foot">
        <span className={`ui-badge ui-badge-${note ? 'warn' : 'success'}`} role="status">
          {!note && <Icon name="check" size={15} />}
          {note || 'Adds up'}
        </span>
        <Button disabled={Boolean(note)} onClick={onDone}>
          Done
        </Button>
      </div>
    </div>
  );
}
