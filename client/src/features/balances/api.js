import { api } from '../../lib/apiClient.js';

export const balancesApi = {
  all: (groupId) => api.get(`/groups/${groupId}/balances`),
  simplified: (groupId) => api.get(`/groups/${groupId}/balances/simplified`),
  mine: (groupId) => api.get(`/groups/${groupId}/balances/me`),
};
