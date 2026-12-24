import mongoose from 'mongoose';
import { MEMBER_STATUSES } from '@splitzy/shared';
import { ApiError } from '../../lib/ApiError.js';
import { Expense } from '../expenses/expense.model.js';
import { Group, activeGroupsOf, groupNameFor } from '../groups/group.model.js';
import { User } from '../users/user.model.js';

// Read-only sums over expenses that are not deleted. Nothing here is stored.
//  - "My spending" is my SHARE of each expense, whoever paid. Payments between friends are not
//    spending, so settlements are left out.
//  - Days and months follow the clock in India.

const TIMEZONE = 'Asia/Kolkata';
const dayOf = { $dateToString: { date: '$date', format: '%Y-%m-%d', timezone: TIMEZONE } };

/** '2026-12' and 1 → '2027-01' */
function shiftMonth(month, by) {
  const [y, m] = month.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1 + by)).toISOString().slice(0, 7);
}
const startOf = (month) => new Date(`${month}-01T00:00:00+05:30`);
const daysIn = (month) => new Date(Date.UTC(...month.split('-').map(Number), 0)).getUTCDate();

/** Adds up `rows` by `key`, biggest first: [['food', 6000], ['travel', 200]] */
function totals(rows, key) {
  const sums = new Map();
  for (const row of rows) sums.set(row[key], (sums.get(row[key]) ?? 0) + row.paise);
  return [...sums].sort((a, b) => b[1] - a[1]);
}
const sum = (rows) => rows.reduce((total, row) => total + row.paise, 0);
const toCategories = (rows) =>
  totals(rows, 'category').map(([category, amountPaise]) => ({ category, amountPaise }));

/** One amount per day of the month. */
function perDay(rows, month) {
  const days = Array(daysIn(month)).fill(0);
  for (const { day, paise } of rows) days[Number(day.slice(8)) - 1] += paise;
  return days;
}

/**
 * My groups by id, with the names in them, and what `find` gets for those groups. Both are asked
 * for together: the database is far from the server, so every step less is felt.
 */
async function withMyGroups(userId, find) {
  const groups = await Group.find(activeGroupsOf(userId)).lean();
  const [found] = await Promise.all([
    find(groups.map((g) => g._id)),
    Group.populate(groups, { path: 'members.user', select: 'name', options: { lean: true } }),
  ]);
  return { found, byId: new Map(groups.map((g) => [String(g._id), g])) };
}
const toGroup = (group, userId) => ({
  id: group._id,
  name: groupNameFor(group, userId),
  type: group.type,
});

/** My share of everything in one month, and day by day for the month before to compare with. */
export async function getMyMonthlyInsights(userId, month) {
  const before = shiftMonth(month, -1);
  const me = new mongoose.Types.ObjectId(String(userId));
  const { found, byId } = await withMyGroups(userId, (groupIds) =>
    Expense.aggregate([
      {
        $match: {
          group: { $in: groupIds },
          isDeleted: false,
          date: { $gte: startOf(before), $lt: startOf(shiftMonth(month, 1)) },
          'splits.user': me,
        },
      },
      { $unwind: '$splits' },
      { $match: { 'splits.user': me } },
      {
        $group: {
          _id: { day: dayOf, category: '$category', group: '$group' },
          paise: { $sum: '$splits.amountPaise' },
        },
      },
    ]),
  );
  const rows = found.map(({ _id, paise }) => ({ ..._id, group: String(_id.group), paise }));
  const now = rows.filter((r) => r.day.startsWith(month));
  const last = rows.filter((r) => r.day.startsWith(before));

  return {
    month,
    totalPaise: sum(now),
    daily: perDay(now, month),
    lastDaily: perDay(last, before),
    byCategory: toCategories(now),
    byGroup: totals(now, 'group').map(([id, amountPaise]) => ({
      ...toGroup(byId.get(id), userId),
      amountPaise,
    })),
  };
}

/** The expenses behind one category of my month, newest first, each with my share. */
export async function getMyCategoryExpenses(userId, month, category) {
  const { found, byId } = await withMyGroups(userId, (groupIds) =>
    Expense.find({
      group: { $in: groupIds },
      isDeleted: false,
      date: { $gte: startOf(month), $lt: startOf(shiftMonth(month, 1)) },
      category,
      'splits.user': userId,
    })
      .sort({ date: -1, createdAt: -1, _id: -1 })
      .lean(),
  );
  return found.map((e) => ({
    id: e._id,
    description: e.description,
    date: e.date,
    myPaise: e.splits.find((s) => String(s.user) === String(userId)).amountPaise,
    group: toGroup(byId.get(String(e.group)), userId),
  }));
}

/** Everything a group has spent since its first expense: on what, when, and who paid. */
export async function getGroupInsights(group, userId) {
  const spent = Expense.aggregate([
    { $match: { group: group._id, isDeleted: false } },
    {
      $group: {
        _id: { day: dayOf, category: '$category', payer: '$paidBy' },
        paise: { $sum: '$amountPaise' },
        mine: {
          $sum: {
            $sum: {
              $map: {
                input: '$splits',
                as: 's',
                in: {
                  $cond: [
                    { $eq: ['$$s.user', new mongoose.Types.ObjectId(String(userId))] },
                    '$$s.amountPaise',
                    0,
                  ],
                },
              },
            },
          },
        },
      },
    },
  ]);
  // Whoever paid is, or was, a member: people who left stay in the group's list.
  const [found, people] = await Promise.all([
    spent,
    User.find({ _id: { $in: group.members.map((m) => m.user) } })
      .select('name avatarUrl')
      .lean(),
  ]);
  const rows = found.map(({ _id, paise, mine }) => ({
    ..._id,
    payer: String(_id.payer),
    paise,
    mine,
  }));

  // Everyone in the group now, and anyone who paid for something before leaving.
  const paid = new Map(totals(rows, 'payer'));
  const active = group.members.filter((m) => m.status === MEMBER_STATUSES.ACTIVE);
  const ids = [...new Set([...paid.keys(), ...active.map((m) => String(m.user))])];
  const byId = new Map(people.map((p) => [String(p._id), p]));

  return {
    totalPaise: sum(rows),
    mySharePaise: rows.reduce((total, row) => total + row.mine, 0),
    byCategory: toCategories(rows),
    byMember: ids
      .filter((id) => byId.has(id))
      .map((id) => ({
        user: { id, name: byId.get(id).name, avatarUrl: byId.get(id).avatarUrl },
        paidPaise: paid.get(id) ?? 0,
      })),
    // Only the days with expenses, oldest first.
    daily: totals(rows, 'day')
      .map(([date, amountPaise]) => ({ date, amountPaise }))
      .sort((a, b) => a.date.localeCompare(b.date)),
  };
}

export async function getBudget(_group) {
  // Not needed by the app: the group's insights and its budgetPaise already say it all.
  throw ApiError.notImplemented('Trip budget');
}
