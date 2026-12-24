import { GROUP_TYPES, MEMBER_ROLES } from '@splitzy/shared';
import { rupees } from '../../../lib/money.js';
import { readGroupForm } from './groupForm.js';

export const isAdmin = (group) => group.myRole === MEMBER_ROLES.ADMIN;
export const notArchived = (groups) => groups?.filter((g) => !g.isArchived);

/** The form for changing a group, filled in with how it is now. */
export const formOf = (group) => ({
  type: group.type,
  name: group.name,
  budget: group.budgetPaise ? rupees(group.budgetPaise) : '',
});

/** Checks it. Returns { body } to send, or { errors } by field. An empty budget takes it away. */
export function readManageForm(form) {
  const { body, errors } = readGroupForm(form);
  if (errors) return { errors };
  const { name, budgetPaise = null } = body;
  return { body: form.type === GROUP_TYPES.TRIP ? { name, budgetPaise } : { name } };
}

const isWaiting = (p) => p.status === 'pending';

/** Why someone can't leave or be removed yet: 'owes', 'gets', 'waiting', or null when they can. */
export function heldBack(userId, { money, payments = [] }) {
  const paise = money?.balances[userId] ?? 0;
  if (paise) return paise < 0 ? 'owes' : 'gets';
  return payments.some((p) => isWaiting(p) && [p.from.id, p.to.id].includes(userId))
    ? 'waiting'
    : null;
}

/** Why the group can't be deleted yet: 'open', 'waiting', or null when it can. */
export function cantDelete({ money, payments = [] }) {
  if (Object.values(money?.balances ?? {}).some((paise) => paise !== 0)) return 'open';
  return payments.some(isWaiting) ? 'waiting' : null;
}

/** Who becomes the admin if I leave as the only one: whoever joined first. The server decides. */
export function nextAdmin(group, myId) {
  const others = group.members.filter((m) => m.id !== myId);
  if (!isAdmin(group) || !others.length) return undefined;
  if (others.some((m) => m.role === MEMBER_ROLES.ADMIN)) return undefined;
  return others.reduce((a, b) => (new Date(b.joinedAt) < new Date(a.joinedAt) ? b : a));
}
