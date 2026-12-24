import { useState } from 'react';
import { GROUP_TYPES } from '@splitzy/shared';
import { Button } from '../../../components/ui/Button.jsx';
import { Input } from '../../../components/ui/Input.jsx';
import { newId } from '../../../lib/newId.js';
import { authErrorMessage, fieldErrors } from '../../auth/lib/errors.js';
import { useCreateGroup } from '../hooks.js';
import { readGroupForm } from '../lib/groupForm.js';
import { TYPES, islandPicture, typeOf } from '../lib/groupTypes.js';

/** Type, name and (for trips) a budget. `form` lives in the parent so the island can show it. */
export function CreateGroupForm({ form, onChange, onCreated }) {
  const create = useCreateGroup();
  const [id] = useState(newId); // the same when creating is tried again
  const [checked, setChecked] = useState({});
  const errors = { ...fieldErrors(create.error), ...checked };

  const set = (change) => {
    onChange({ ...form, ...change });
    setChecked({});
    if (create.error) create.reset();
  };
  const submit = (e) => {
    e.preventDefault();
    if (create.isPending) return;
    const { body, errors: found } = readGroupForm(form);
    setChecked(found ?? {});
    if (body) create.mutate({ id, ...body }, { onSuccess: onCreated });
  };

  return (
    <form className="gr-side" onSubmit={submit} noValidate>
      <fieldset className="gr-types">
        <legend>Type of group</legend>
        {TYPES.map((t) => (
          <label key={t.id}>
            <input
              type="radio"
              name="type"
              value={t.id}
              checked={form.type === t.id}
              onChange={() => set({ type: t.id })}
            />
            <img src={islandPicture(t.id)} alt="" />
            {t.label}
          </label>
        ))}
      </fieldset>
      <Input
        label="Group name"
        placeholder={typeOf(form.type).example}
        autoComplete="off"
        maxLength={80}
        value={form.name}
        error={errors.name}
        onChange={(e) => set({ name: e.target.value })}
      />
      {form.type === GROUP_TYPES.TRIP && (
        <Input
          label="Trip budget (optional)"
          placeholder="₹40,000"
          inputMode="decimal"
          autoComplete="off"
          value={form.budget}
          error={errors.budgetPaise}
          onChange={(e) => set({ budget: e.target.value })}
        />
      )}
      {create.error && !errors.name && !errors.budgetPaise && (
        <p className="gr-error" role="alert">
          {authErrorMessage(create.error)}
        </p>
      )}
      <Button type="submit" loading={create.isPending}>
        Create group
      </Button>
    </form>
  );
}
