import { GROUP_TYPES, MEMBER_STATUSES, SETTLEMENT_STATUSES, formatPaise } from '@splitzy/shared';
import { env } from '../../config/env.js';
import { mailMode, sendMail } from '../../config/mailer.js';
import { ApiError } from '../../lib/ApiError.js';
import { nudgeEmail } from '../../lib/emails/nudgeEmail.js';
import { indiaDay } from '../../lib/indiaTime.js';
import { logger } from '../../lib/logger.js';
import { groupNameFor } from '../groups/group.model.js';
import { JobRun } from '../jobs/jobRun.model.js';
import { runOnce } from '../jobs/runOnce.js';
import { createNotifications } from '../notifications/notifications.service.js';
import { Settlement } from '../settlements/settlement.model.js';
import { owedBetween } from '../settlements/settlements.service.js';
import { User } from '../users/user.model.js';

// "Remind Rohit": a note in the app, and an email if Rohit has those switched on.
//  - Only for money the friend owes ME in "Who pays whom", and only while it is open.
//  - Not while the friend's payment waits for my answer: then it's my turn.
//  - Also in an archived group: friends can still pay each other back there.
//  - Once a day (in India) for each friend in each group.

const nudgeJob = (group, friendId, myId) => `nudge:${group._id}:${friendId}:${myId}`;

/** Everything the pop-up needs. */
export async function getReminder(group, myId, friendId) {
  const isMember = group.members.some(
    (m) => m.user.equals(friendId) && m.status === MEMBER_STATUSES.ACTIVE,
  );
  if (String(friendId) === String(myId) || !isMember) throw ApiError.notFound('Friend');

  const [amountPaise, waiting, reminded, friend] = await Promise.all([
    owedBetween(group._id, friendId, myId),
    Settlement.exists({
      group: group._id,
      from: friendId,
      to: myId,
      status: SETTLEMENT_STATUSES.PENDING,
    }),
    JobRun.exists({ job: nudgeJob(group, friendId, myId), period: indiaDay() }),
    User.findById(friendId).select('name avatarUrl').lean(),
    group.populate('members.user', 'name'),
  ]);
  return {
    to: { id: friend._id, name: friend.name, avatarUrl: friend.avatarUrl },
    group: { id: group._id, name: groupNameFor(group, myId), type: group.type },
    amountPaise,
    saysPaid: Boolean(waiting),
    remindedToday: Boolean(reminded),
  };
}

/** Errors are only logged: the note in the app is already there. */
function emailFriend(friend, details) {
  sendMail({ to: friend.email, ...nudgeEmail({ name: friend.name, ...details }) }).catch((err) =>
    logger.error({ err: err.message, userId: friend._id, mailMode }, 'Could not send reminder'),
  );
}

export async function sendReminder(group, myId, friendId) {
  const reminder = await getReminder(group, myId, friendId);
  if (!reminder.amountPaise) {
    throw ApiError.conflict('They don’t owe you anything here', 'NOTHING_OWED');
  }
  if (reminder.saysPaid) {
    throw ApiError.conflict('They say they paid. Did you get it?', 'SAYS_PAID');
  }

  const [me, friend] = await Promise.all([
    User.findById(myId).select('name').lean(),
    User.findById(friendId).select('name email emailReminders isDeleted').lean(),
  ]);
  const amount = formatPaise(reminder.amountPaise).replace(/\.00$/, '');
  const groupName = group.type === GROUP_TYPES.DIRECT ? null : group.name;
  const link = `/app/groups/${group._id}?pay=${group._id}.${myId}`;

  const { skipped } = await runOnce(nudgeJob(group, friendId, myId), indiaDay(), () =>
    createNotifications([
      {
        user: friendId,
        type: 'reminder',
        message: `${me.name} is waiting for ${amount}${groupName ? ` in ${groupName}` : ''}`,
        link,
      },
    ]).then(() => null),
  );
  if (skipped) throw ApiError.conflict('You already sent a reminder today', 'ALREADY_REMINDED');

  if (friend.emailReminders !== false && !friend.isDeleted) {
    emailFriend(friend, { from: me.name, amount, groupName, appUrl: env.clientUrl, link });
  }
  return { ...reminder, remindedToday: true };
}
