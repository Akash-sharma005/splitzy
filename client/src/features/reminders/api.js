import { api } from '../../lib/apiClient.js';

const path = (groupId, friendId) => `/groups/${groupId}/reminders/${friendId}`;

export const remindersApi = {
  get: (groupId, friendId) => api.get(path(groupId, friendId)),
  send: (groupId, friendId) => api.post(path(groupId, friendId)),
};
