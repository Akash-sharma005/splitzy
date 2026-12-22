import { api } from '../../lib/apiClient.js';

export const groupsApi = {
  list: () => api.get('/groups'),
  get: (groupId) => api.get(`/groups/${groupId}`),
  create: (body) => api.post('/groups', body),
  update: (groupId, body) => api.patch(`/groups/${groupId}`, body),
  archive: (groupId) => api.post(`/groups/${groupId}/archive`),
  unarchive: (groupId) => api.post(`/groups/${groupId}/unarchive`),
  remove: (groupId) => api.delete(`/groups/${groupId}`),
  invite: (groupId) => api.get(`/groups/${groupId}/invite-link`),
  resetInvite: (groupId) => api.post(`/groups/${groupId}/invite-link`),
  disableInvite: (groupId) => api.delete(`/groups/${groupId}/invite-link`),
  previewInvite: (token) => api.get(`/invites/${token}`),
  join: (token) => api.post(`/invites/${token}/join`),
  setRole: (groupId, userId, role) => api.patch(`/groups/${groupId}/members/${userId}`, { role }),
  removeMember: (groupId, userId) => api.delete(`/groups/${groupId}/members/${userId}`),
  leave: (groupId) => api.post(`/groups/${groupId}/leave`),
  budget: (groupId) => api.get(`/groups/${groupId}/budget`),
  direct: (friendId) => api.post(`/direct/${friendId}`),
};
