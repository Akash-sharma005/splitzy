import { api } from '../../lib/apiClient.js';

export const authApi = {
  me: () => api.get('/auth/me').then((d) => d.user),
  login: (body) => api.post('/auth/login', body).then((d) => d.user),
  signup: (body) => api.post('/auth/signup', body).then((d) => d.user),
  logout: () => api.post('/auth/logout'),
  logoutAll: () => api.post('/auth/logout-all'),
  forgotPassword: (body) => api.post('/auth/forgot-password', body),
  resetPassword: (body) => api.post('/auth/reset-password', body),
};
