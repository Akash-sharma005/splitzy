import crypto from 'node:crypto';
import { INVITE_DAYS } from '@splitzy/shared';
import { env } from '../../config/env.js';
import { hashToken, randomToken } from '../../lib/tokens.js';

/**
 * The secret part of an invite link (/invite/<token>). It is worked out from the group's random
 * seed and a server secret, so members can see the same link again without us storing it.
 */
export function inviteTokenOf(groupId, seed) {
  return crypto
    .createHmac('sha256', env.jwtRefreshSecret)
    .update(`invite:${groupId}:${seed}`)
    .digest('base64url')
    .slice(0, 24); // 144 bits: short enough to share, far too many to guess
}

/** Fields to save on the group for a fresh link. Any earlier link stops working. */
export function newInvite(groupId) {
  const inviteSeed = randomToken(16);
  return {
    inviteSeed,
    inviteTokenHash: hashToken(inviteTokenOf(groupId, inviteSeed)),
    inviteExpiresAt: new Date(Date.now() + INVITE_DAYS * 24 * 60 * 60 * 1000),
  };
}
