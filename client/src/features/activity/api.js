import { api } from '../../lib/apiClient.js';

export const activityApi = {
  mine: (params) => api.getPage('/activity', params),
  group: (groupId, params) => api.getPage(`/groups/${groupId}/activity`, params),
};
