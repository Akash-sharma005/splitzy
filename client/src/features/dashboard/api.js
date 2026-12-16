import { api } from '../../lib/apiClient.js';

export const dashboardApi = {
  summary: () => api.get('/users/me/summary'),
  friends: () => api.get('/users/me/friends'),
};
