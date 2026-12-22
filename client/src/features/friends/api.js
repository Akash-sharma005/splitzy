import { api } from '../../lib/apiClient.js';

export const friendsApi = {
  list: () => api.get('/users/me/friends'),
};
