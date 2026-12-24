import {
  GROUP_TYPES,
  MEMBER_STATUSES,
  SETTLEMENT_STATUSES,
  formatPaise,
  simplifyDebts,
} from '@splitzy/shared';
import { env } from '../../config/env.js';
import { sendMail } from '../../config/mailer.js';
import { weeklyReminderEmail } from '../../lib/emails/weeklyReminderEmail.js';
import { daysBefore, indiaWeek } from '../../lib/indiaTime.js';
import { logger } from '../../lib/logger.js';
import { calculateBalances } from '../balances/balances.service.js';
import { Group } from '../groups/group.model.js';
import { runOnce } from '../jobs/runOnce.js';
import { Settlement } from '../settlements/settlement.model.js';

// The Monday email: one per person, with everything they owe.
//  - Only people who have owed money in that group for more than 3 days.
//  - Payments that wait for the other person's answer are left out.
//  - Archived groups are left out: they are put away. A friend can still tap Remind there.
//  - Only people who left "Email reminders" on.

const DAYS_OPEN = 3;
const rupees = (paise) => formatPaise(paise).replace(/\.00$/, '');

/** @returns {Promise<{ user, totalPaise, items: { to, groupName, amountPaise }[] }[]>} */
export async function findDues(now = new Date()) {
  const groups = await Group.find({ isArchived: { $ne: true } })
    .populate('members.user', 'name email emailReminders isDeleted')
    .lean();
  const ids = groups.map((g) => g._id);
  const [balances, before, pending] = await Promise.all([
    calculateBalances(ids),
    calculateBalances(ids, { addedBefore: daysBefore(DAYS_OPEN, now) }),
    Settlement.find({ group: { $in: ids }, status: SETTLEMENT_STATUSES.PENDING }).lean(),
  ]);
  const answered = new Set(pending.map((s) => `${s.group}:${s.from}:${s.to}`));

  const dues = new Map();
  for (const group of groups) {
    const id = String(group._id);
    const active = new Map(
      group.members
        .filter((m) => m.user && !m.user.isDeleted && m.status === MEMBER_STATUSES.ACTIVE)
        .map((m) => [String(m.user._id), m.user]),
    );
    for (const { from, to, amountPaise } of simplifyDebts(balances.get(id))) {
      const user = active.get(from);
      const friend = active.get(to);
      const owedForDays = (before.get(id)[from] ?? 0) < 0;
      if (!user || !friend || !owedForDays || user.emailReminders === false) continue;
      if (answered.has(`${id}:${from}:${to}`)) continue;
      if (!dues.has(from)) dues.set(from, { user, totalPaise: 0, items: [] });
      const mine = dues.get(from);
      mine.totalPaise += amountPaise;
      mine.items.push({
        to: friend.name,
        groupName: group.type === GROUP_TYPES.DIRECT ? null : group.name,
        amountPaise,
      });
    }
  }
  return [...dues.values()];
}

/** Safe to run again in the same week: everyone gets it once, and only failed ones are retried. */
export async function sendWeeklyReminders(now = new Date()) {
  const count = { sent: 0, skipped: 0, failed: 0 };
  for (const { user, totalPaise, items } of await findDues(now)) {
    const email = weeklyReminderEmail({
      name: user.name,
      total: rupees(totalPaise),
      items: items
        .sort((a, b) => b.amountPaise - a.amountPaise)
        .map((i) => ({ ...i, amount: rupees(i.amountPaise) })),
      appUrl: env.clientUrl,
    });
    try {
      const { skipped } = await runOnce(`weekly-reminder:${user._id}`, indiaWeek(now), () =>
        sendMail({ to: user.email, ...email }).then(() => null),
      );
      count[skipped ? 'skipped' : 'sent'] += 1;
    } catch (err) {
      count.failed += 1;
      logger.error({ err: err.message, userId: user._id }, 'Could not send weekly reminder');
    }
  }
  return count;
}
