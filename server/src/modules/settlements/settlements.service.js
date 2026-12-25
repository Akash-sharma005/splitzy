import {
  GROUP_TYPES,
  MEMBER_STATUSES,
  SETTLEMENT_STATUSES,
  SOCKET_EVENTS,
  formatPaise,
  simplifyDebts,
} from '@splitzy/shared';
import { withTransaction } from '../../config/db.js';
import { ApiError } from '../../lib/ApiError.js';
import { pageMeta } from '../../lib/pagination.js';
import { emitToGroup } from '../../socket/emit.js';
import { logActivity } from '../activity/activity.service.js';
import { calculateGroupBalances } from '../balances/balances.service.js';
import { Group, activeGroupsOf, groupNameFor, holdGroup } from '../groups/group.model.js';
import { createNotifications, emitNotifications } from '../notifications/notifications.service.js';
import { User } from '../users/user.model.js';
import { Settlement } from './settlement.model.js';

// "I've paid → Confirm" flow. Rules from the architecture doc:
//  - Create: the payer is me, `to` is an active member, never more than I owe them. It starts
//    as pending, and there is only one pending payment at a time between two people in a group.
//  - Confirm/reject: receiver only. Cancel: payer only. All of them ONLY while still pending,
//    with one conditional write, so tapping twice can't confirm twice.
//  - The payment, its activity entry and its notification are saved in ONE transaction;
//    sockets hear after it.
//  - An archived group still takes payments, so nobody's money gets stuck there.
//  - Only CONFIRMED settlements count in balances.

const { PENDING, CONFIRMED, REJECTED } = SETTLEMENT_STATUSES;
const PEOPLE = 'name avatarUrl';

/** What the app gets for a payment. The group's members must be populated. */
function toView(s, group, userId) {
  const person = (id) => {
    const { user } = group.members.find((m) => String(m.user._id) === String(id));
    return { id: user._id, name: user.name, avatarUrl: user.avatarUrl };
  };
  return {
    id: s._id,
    group: { id: group._id, name: groupNameFor(group, userId), type: group.type },
    from: person(s.from),
    to: person(s.to),
    amountPaise: s.amountPaise,
    status: s.status,
    method: s.method,
    note: s.note,
    createdAt: s.createdAt,
    confirmedAt: s.confirmedAt,
  };
}

async function viewOf(settlement, group, userId) {
  await group.populate('members.user', PEOPLE);
  return toView(settlement, group, userId);
}

function assertCanReceive(group, payerId, toUserId) {
  if (String(payerId) === String(toUserId)) throw ApiError.badRequest('You can’t pay yourself');
  const isMember = group.members.some(
    (m) => m.user.equals(toUserId) && m.status === MEMBER_STATUSES.ACTIVE,
  );
  if (!isMember) throw ApiError.notFound('Friend');
}

/** What `from` pays `to` in "Who pays whom", so it always matches what the group page shows. */
export async function owedBetween(groupId, from, to, options) {
  const transfers = simplifyDebts(await calculateGroupBalances(groupId, options));
  const mine = transfers.find((t) => t.from === String(from) && t.to === String(to));
  return mine?.amountPaise ?? 0;
}

/** Saves the activity entry and tells the other person. */
async function record({ group, settlement, actorId, action, say, link = '' }, session) {
  const isPayer = settlement.from.equals(actorId);
  const other = isPayer ? settlement.to : settlement.from;
  await logActivity(
    {
      group: group._id,
      actor: actorId,
      action,
      targetType: 'settlement',
      targetId: settlement._id,
      changes: [
        { field: 'amountPaise', newValue: settlement.amountPaise },
        { field: 'person', newValue: other },
      ],
    },
    { session },
  );
  if (!say) return [];
  const actor = await User.findById(actorId).select('name').session(session).lean();
  const amount = formatPaise(settlement.amountPaise).replace(/\.00$/, '');
  const where = group.type === GROUP_TYPES.DIRECT ? '' : ` in ${group.name}`;
  return createNotifications(
    [
      {
        user: other,
        type: action,
        message: say(actor.name, amount, where),
        link: `/app/groups/${group._id}${link}`,
      },
    ],
    { session },
  );
}

function announce(event, group, settlementId, notes = []) {
  emitToGroup(group._id, event, { groupId: group._id, settlementId });
  emitNotifications(notes);
}

/** Everything the Pay pop-up needs. The app builds the QR code and links from the UPI ID. */
export async function getPayInfo(group, payerId, toUserId) {
  assertCanReceive(group, payerId, toUserId);
  const [amountPaise, to] = await Promise.all([
    owedBetween(group._id, payerId, toUserId),
    User.findById(toUserId).select(`${PEOPLE} upiId`).lean(),
    group.populate('members.user', 'name'),
  ]);
  return {
    to: { id: to._id, name: to.name, avatarUrl: to.avatarUrl },
    group: { id: group._id, name: groupNameFor(group, payerId), type: group.type },
    amountPaise,
    upiId: to.upiId ?? null,
  };
}

const alreadyWaiting = () =>
  ApiError.conflict('Your last payment is still waiting for an answer', 'ALREADY_PENDING');

export async function createSettlement(group, payerId, { id, to, amountPaise, method, note }) {
  let saved;
  try {
    saved = await withTransaction(async (session) => {
      const now = await holdGroup(group._id, payerId, session);
      if (!now) throw ApiError.notFound('Group');
      // Sent again because the answer got lost: this payment is already there.
      const before =
        id &&
        (await Settlement.findOne({ _id: id, group: group._id, from: payerId }).session(session));
      if (before) {
        if (before.amountPaise !== amountPaise || !before.to.equals(to)) {
          const sent = formatPaise(before.amountPaise).replace(/\.00$/, '');
          throw ApiError.alreadySaved(`Your payment of ${sent}`);
        }
        return { settlement: before };
      }
      assertCanReceive(now, payerId, to);
      const pair = { group: group._id, from: payerId, to };
      if (await Settlement.exists({ ...pair, status: PENDING }).session(session)) {
        throw alreadyWaiting();
      }
      const owed = await owedBetween(group._id, payerId, to, { session });
      if (amountPaise > owed) {
        const message = owed ? `You only owe ${formatPaise(owed)}` : 'You don’t owe them anything';
        throw ApiError.validation([{ field: 'amountPaise', message }]);
      }
      const [settlement] = await Settlement.create(
        [{ ...(id && { _id: id }), ...pair, amountPaise, method, note }],
        {
          session,
        },
      );
      const notes = await record(
        {
          group,
          settlement,
          actorId: payerId,
          action: 'settlement_requested',
          say: (name, amount, where) => `${name} paid you ${amount}${where}. Did you get it?`,
        },
        session,
      );
      return { settlement, notes };
    });
  } catch (err) {
    if (err.code === 11000) throw alreadyWaiting(); // tapped twice at the same moment
    throw err;
  }

  if (saved.notes) {
    announce(SOCKET_EVENTS.SETTLEMENT_REQUESTED, group, saved.settlement._id, saved.notes);
  }
  return viewOf(saved.settlement, group, payerId);
}

/** Newest first. */
export async function listSettlements(group, userId, { status }, { page, limit, skip }) {
  const filter = { group: group._id, ...(status && { status }) };
  const [items, total] = await Promise.all([
    Settlement.find(filter).sort({ createdAt: -1, _id: -1 }).skip(skip).limit(limit).lean(),
    Settlement.countDocuments(filter),
    group.populate('members.user', PEOPLE),
  ]);
  return {
    items: items.map((s) => toView(s, group, userId)),
    meta: pageMeta({ page, limit }, total),
  };
}

/** Why a payment could not be answered or taken back. */
async function whyNot(group, settlementId, role, userId, session) {
  const s = await Settlement.findOne({ _id: settlementId, group: group._id })
    .session(session)
    .lean();
  if (!s) return ApiError.notFound('Payment');
  if (String(s[role]) !== String(userId)) {
    return ApiError.forbidden(
      role === 'to' ? 'Only the person who was paid can answer' : 'Only the payer can take it back',
    );
  }
  return ApiError.conflict('This payment was already answered', 'ALREADY_HANDLED');
}

const ANSWERS = {
  [CONFIRMED]: {
    stamp: 'confirmedAt',
    action: 'settlement_confirmed',
    event: SOCKET_EVENTS.SETTLEMENT_CONFIRMED,
    say: (name, amount, where) => `${name} got your ${amount}${where}`,
  },
  [REJECTED]: {
    stamp: 'rejectedAt',
    action: 'settlement_rejected',
    event: SOCKET_EVENTS.SETTLEMENT_REJECTED,
    say: (name, amount, where) => `${name} hasn’t got your ${amount}${where} yet`,
  },
};

async function answer(group, userId, settlementId, status) {
  const { stamp, action, event, say } = ANSWERS[status];
  const { settlement, notes } = await withTransaction(async (session) => {
    const doc = await Settlement.findOneAndUpdate(
      { _id: settlementId, group: group._id, to: userId, status: PENDING },
      { status, [stamp]: new Date() },
      { returnDocument: 'after', session },
    );
    if (!doc) throw await whyNot(group, settlementId, 'to', userId, session);
    const link = status === REJECTED ? `?pay=${group._id}.${userId}` : '';
    const told = await record(
      { group, settlement: doc, actorId: userId, action, say, link },
      session,
    );
    return { settlement: doc, notes: told };
  });
  announce(event, group, settlement._id, notes);
  return viewOf(settlement, group, userId);
}

export const confirmSettlement = (group, userId, id) => answer(group, userId, id, CONFIRMED);
export const rejectSettlement = (group, userId, id) => answer(group, userId, id, REJECTED);

/** "I didn't pay". The payment goes away; the activity log keeps that it happened. */
export async function cancelSettlement(group, userId, settlementId) {
  await withTransaction(async (session) => {
    const settlement = await Settlement.findOneAndDelete(
      { _id: settlementId, group: group._id, from: userId, status: PENDING },
      { session },
    );
    if (!settlement) throw await whyNot(group, settlementId, 'from', userId, session);
    await record({ group, settlement, actorId: userId, action: 'settlement_cancelled' }, session);
  });
  announce(SOCKET_EVENTS.SETTLEMENT_CANCELLED, group, settlementId);
  return { id: settlementId };
}

/** Payments that wait for my answer, from all my groups. Oldest first. */
export async function listPendingForMe(userId) {
  const groups = await Group.find(activeGroupsOf(userId)).populate('members.user', PEOPLE).lean();
  const byId = new Map(groups.map((g) => [String(g._id), g]));
  const items = await Settlement.find({
    to: userId,
    status: PENDING,
    group: { $in: groups.map((g) => g._id) },
  })
    .sort({ createdAt: 1, _id: 1 })
    .lean();
  return items.map((s) => toView(s, byId.get(String(s.group)), userId));
}
