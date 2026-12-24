// The ONLY way services talk to sockets. Rule: save to MongoDB first, emit after success.

let io = null;

export const rooms = {
  user: (id) => `user:${id}`,
  group: (id) => `group:${id}`,
  session: (id) => `session:${id}`,
};

export function setIO(instance) {
  io = instance;
}

export function emitToUser(userId, event, payload) {
  io?.to(rooms.user(userId)).emit(event, payload);
}

export function emitToGroup(groupId, event, payload) {
  io?.to(rooms.group(groupId)).emit(event, payload);
}

/** After someone joins a group, put all their open sockets into the group room. */
export function joinUserToGroupRoom(userId, groupId) {
  io?.in(rooms.user(userId)).socketsJoin(rooms.group(groupId));
}

export function removeUserFromGroupRoom(userId, groupId) {
  io?.in(rooms.user(userId)).socketsLeave(rooms.group(groupId));
}

/** A device was logged out: stop its live updates. */
export function disconnectSession(sessionId) {
  io?.in(rooms.session(sessionId)).disconnectSockets();
}

/** Every device of this person was logged out. */
export function disconnectUser(userId) {
  io?.in(rooms.user(userId)).disconnectSockets();
}
