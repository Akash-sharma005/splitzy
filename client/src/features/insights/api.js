import { api } from '../../lib/apiClient.js';

export const insightsApi = {
  mine: (month) => api.get('/users/me/insights', { month }),
  group: (groupId) => api.get(`/groups/${groupId}/insights`),
};
