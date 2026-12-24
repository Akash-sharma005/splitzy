import { api } from '../../lib/apiClient.js';

export const insightsApi = {
  mine: (month) => api.get('/users/me/insights', { month }),
  expenses: (month, category) => api.get('/users/me/insights/expenses', { month, category }),
  group: (groupId) => api.get(`/groups/${groupId}/insights`),
};
