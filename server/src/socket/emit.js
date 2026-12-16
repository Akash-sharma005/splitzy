// The ONLY way services talk to sockets. Rule: save to MongoDB first, emit after success.

let io = null;

export const rooms = {
  user: (id) => `user:${id}`,
  group: (id) => `group:${id}`,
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
