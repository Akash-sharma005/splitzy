import { api } from '../../lib/apiClient.js';

export const authApi = {
  me: () => api.get('/auth/me').then((d) => d.user),
  login: (body) => api.post('/auth/login', body).then((d) => d.user),
  // Signing up: the form first, then the code from the email.
  signup: (body) => api.post('/auth/signup', body),
  pendingSignup: () => api.get('/auth/signup'),
  resendCode: () => api.post('/auth/signup/resend'),
  verifySignup: (code) => api.post('/auth/signup/verify', { code }).then((d) => d.user),
  cancelSignup: () => api.delete('/auth/signup'),
  logout: () => api.post('/auth/logout'),
  logoutAll: () => api.post('/auth/logout-all'),
  forgotPassword: (body) => api.post('/auth/forgot-password', body),
  resetPassword: (body) => api.post('/auth/reset-password', body),
};
