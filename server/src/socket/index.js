import { Server } from 'socket.io';
import { MEMBER_STATUSES } from '@splitzy/shared';
import { env } from '../config/env.js';
import { logger } from '../lib/logger.js';
import { Group } from '../modules/groups/group.model.js';
import { rooms, setIO } from './emit.js';
import { socketAuth } from './socketAuth.js';

export function initSocket(httpServer) {
  const io = new Server(httpServer, {
    // Same origin in production; in dev the Vite proxy forwards /socket.io too.
    cors: env.isProd ? undefined : { origin: env.clientUrl, credentials: true },
  });

  io.use(socketAuth);

  io.on('connection', async (socket) => {
    const { userId, sessionId } = socket.data;
    socket.join([rooms.user(userId), rooms.session(sessionId)]);

    try {
      const groups = await Group.find({
        members: { $elemMatch: { user: userId, status: MEMBER_STATUSES.ACTIVE } },
      })
        .select('_id')
        .lean();
      socket.join(groups.map((g) => rooms.group(g._id)));
    } catch (err) {
      logger.error({ err, userId }, 'Failed to join group rooms');
    }
  });

  setIO(io);
  return io;
}
