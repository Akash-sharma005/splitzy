import { BUDGET_ALERT_THRESHOLDS, MEMBER_STATUSES, formatPaise } from '@splitzy/shared';
import { logger } from '../../lib/logger.js';
import { totalSpent } from '../balances/balances.service.js';
import { Group } from '../groups/group.model.js';
import { runOnce } from '../jobs/runOnce.js';
import { createNotifications } from '../notifications/notifications.service.js';

const rupees = (paise) => formatPaise(paise).replace(/\.00$/, '');

function words({ name, budgetPaise }, spentPaise) {
  const left = budgetPaise - spentPaise;
  if (left < 0) return `${name} is ${rupees(-left)} over budget`;
  if (left === 0) return `${name} has used all of its budget`;
  const percent = Math.floor((spentPaise * 100) / budgetPaise);
  return `${name} has used ${percent}% of its budget. ${rupees(left)} left`;
}

async function tellMembers(group, spentPaise) {
  const people = group.members.filter((m) => m.status === MEMBER_STATUSES.ACTIVE);
  await createNotifications(
    people.map(({ user }) => ({
      user,
      type: 'budget_alert',
      message: words(group, spentPaise),
      link: `/app/groups/${group._id}?tab=insights`,
    })),
  );
}

/**
 * Tells everyone in a trip when 80% and 100% of the budget is used: once each, and again only if
 * the budget itself is changed. One big expense that passes both gives one alert.
 * Never throws: the expense is already saved.
 */
export async function checkBudget(group) {
  const { budgetPaise } = group;
  if (!budgetPaise) return;
  try {
    const spentPaise = await totalSpent(group._id);
    const passed = BUDGET_ALERT_THRESHOLDS.filter((t) => spentPaise * 100 >= budgetPaise * t);
    const highest = passed.at(-1);
    for (const threshold of passed) {
      await runOnce('budget-alert', `${group._id}:${budgetPaise}:${threshold}`, async () => {
        if (threshold === highest) await tellMembers(group, spentPaise);
      });
    }
  } catch (err) {
    logger.error({ err, groupId: group._id }, 'Could not check the trip budget');
  }
}

export async function checkAllBudgets() {
  const trips = await Group.find({ budgetPaise: { $gt: 0 }, isArchived: { $ne: true } }).lean();
  for (const trip of trips) await checkBudget(trip);
  return { checked: trips.length };
}
