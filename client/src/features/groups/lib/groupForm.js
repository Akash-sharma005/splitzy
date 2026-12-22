import { GROUP_TYPES, toPaise } from '@splitzy/shared';

const MAX_NAME = 80;

/** Checks the "Create a group" form. Returns { body } to send, or { errors } by field. */
export function readGroupForm({ name, type, budget }) {
  const errors = {};
  const body = { name: name.trim(), type };
  if (!body.name) errors.name = 'Give your group a name';
  else if (body.name.length > MAX_NAME) errors.name = `Keep it under ${MAX_NAME} letters`;

  const amount = budget.replace(/[₹\s]/g, '');
  if (type === GROUP_TYPES.TRIP && amount) {
    const paise = parse(amount);
    if (paise > 0 && Number.isSafeInteger(paise)) body.budgetPaise = paise;
    else errors.budgetPaise = 'Enter an amount, like 40,000';
  }
  return Object.keys(errors).length ? { errors } : { body };
}

function parse(amount) {
  try {
    return toPaise(amount);
  } catch {
    return 0;
  }
}
