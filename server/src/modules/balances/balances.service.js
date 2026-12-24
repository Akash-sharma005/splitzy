import { SETTLEMENT_STATUSES, simplifyDebts } from '@splitzy/shared';
import { Expense } from '../expenses/expense.model.js';
import { Settlement } from '../settlements/settlement.model.js';
import { User } from '../users/user.model.js';

// Balances are CALCULATED, never stored.
//
//   balance = paid − share of expenses + confirmed settlements sent − confirmed settlements received
//
// Positive → is owed money. Negative → owes money. All balances in a group sum to 0.

/** Adds up { user, paise } entries per group and person. */
const sumEntries = (entries) => [
  { $project: { group: 1, entry: entries } },
  { $unwind: '$entry' },
  { $group: { _id: { group: '$group', user: '$entry.user' }, paise: { $sum: '$entry.paise' } } },
];
const minus = (value) => ({ $multiply: [value, -1] });

/**
 * `addedBefore` leaves out newer expenses but keeps every payment: whoever is still below zero
 * then has owed money since before that moment.
 * @returns {Promise<Map<string, Record<string, number>>>} groupId → { userId: net paise }
 */
export async function calculateBalances(groupIds, { session, addedBefore } = {}) {
  const old = addedBefore && { createdAt: { $lt: addedBefore } };
  const rows = await Promise.all([
    Expense.aggregate([
      { $match: { group: { $in: groupIds }, isDeleted: false, ...old } },
      ...sumEntries({
        $concatArrays: [
          [{ user: '$paidBy', paise: '$amountPaise' }],
          {
            $map: {
              input: '$splits',
              as: 's',
              in: { user: '$$s.user', paise: minus('$$s.amountPaise') },
            },
          },
        ],
      }),
    ]).session(session ?? null),
    Settlement.aggregate([
      { $match: { group: { $in: groupIds }, status: SETTLEMENT_STATUSES.CONFIRMED } },
      ...sumEntries([
        { user: '$from', paise: '$amountPaise' },
        { user: '$to', paise: minus('$amountPaise') },
      ]),
    ]).session(session ?? null),
  ]);

  const result = new Map(groupIds.map((id) => [String(id), {}]));
  for (const { _id, paise } of rows.flat()) {
    const net = result.get(String(_id.group));
    net[_id.user] = (net[_id.user] ?? 0) + paise;
  }
  return result;
}

/** @returns {Promise<Record<string, number>>} userId → net paise */
export async function calculateGroupBalances(groupId, options) {
  return (await calculateBalances([groupId], options)).get(String(groupId));
}

/** Used when someone leaves or is removed (must be 0). */
export async function getMemberBalance(groupId, userId, options) {
  return (await calculateGroupBalances(groupId, options))[userId] ?? 0;
}

export async function totalSpent(groupId) {
  const [row] = await Expense.aggregate([
    { $match: { group: groupId, isDeleted: false } },
    { $group: { _id: null, paise: { $sum: '$amountPaise' } } },
  ]);
  return row?.paise ?? 0;
}

/** Everyone's balance, including people who left but still have one. */
export async function getGroupBalances(group) {
  const net = await calculateGroupBalances(group._id);
  const ids = [...new Set([...group.members.map((m) => String(m.user)), ...Object.keys(net)])];
  return ids.map((userId) => ({ userId, netPaise: net[userId] ?? 0 }));
}

/** The fewest payments that settle the group, with names, and what was spent in total. */
export async function getSimplified(group) {
  const [net, spentPaise] = await Promise.all([
    calculateGroupBalances(group._id),
    totalSpent(group._id),
  ]);
  const transfers = simplifyDebts(net);
  const people = await User.find({ _id: { $in: transfers.flatMap((t) => [t.from, t.to]) } })
    .select('name avatarUrl')
    .lean();
  const person = (id) => {
    const { name, avatarUrl } = people.find((p) => String(p._id) === id);
    return { id, name, avatarUrl };
  };
  return {
    spentPaise,
    balances: net,
    transfers: transfers.map((t) => ({ ...t, from: person(t.from), to: person(t.to) })),
  };
}

/** My balance, and only the payments I am part of. */
export async function getMyBalances(group, userId) {
  const { balances, transfers } = await getSimplified(group);
  return {
    netPaise: balances[userId] ?? 0,
    transfers: transfers.filter((t) => t.from.id === userId || t.to.id === userId),
  };
}
