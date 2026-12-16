import { api } from '../../lib/apiClient.js';

export const settingsApi = {
  updateProfile: (body) => api.patch('/users/me', body).then((d) => d.user),
  changePassword: (body) => api.patch('/users/me/password', body),
};
