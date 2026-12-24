import { useState } from 'react';
import { GROUP_TYPES } from '@splitzy/shared';
import { Button } from '../../../components/ui/Button.jsx';
import { Input } from '../../../components/ui/Input.jsx';
import { authErrorMessage, fieldErrors } from '../../auth/lib/errors.js';
import { useUpdateGroup } from '../hooks.js';
import { readManageForm } from '../lib/manage.js';

/** Rename the group and, for a trip, change its budget. `onName` shows the name on the board. */
export function ManageForm({ group, start, onName, onDone }) {
  const [form, setForm] = useState(start);
  const [checked, setChecked] = useState({});
  const save = useUpdateGroup(group.id);
  const errors = { ...fieldErrors(save.error), ...checked };

  const set = (change) => {
    setForm({ ...form, ...change });
    setChecked({});
    if (save.error) save.reset();
  };
  const submit = (e) => {
    e.preventDefault();
    if (save.isPending) return;
    const { body, errors: found } = readManageForm(form);
    setChecked(found ?? {});
    if (body) save.mutate(body, { onSuccess: onDone });
  };
  return (
    <form className="gr-side" onSubmit={submit} noValidate>
      <Input
        label="Group name"
        autoComplete="off"
        maxLength={80}
        value={form.name}
        error={errors.name}
        onChange={(e) => {
          set({ name: e.target.value });
          onName(e.target.value.trim());
        }}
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
      {save.error && !errors.name && !errors.budgetPaise && (
        <p className="gr-error" role="alert">
          {authErrorMessage(save.error)}
        </p>
      )}
      <Button type="submit" loading={save.isPending}>
        Save
      </Button>
    </form>
  );
}
