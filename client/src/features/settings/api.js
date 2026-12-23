import { api } from '../../lib/apiClient.js';

export const settingsApi = {
  updateProfile: (body) => api.patch('/users/me', body).then((d) => d.user),
  changePassword: (body) => api.patch('/users/me/password', body),
  devices: () => api.get('/auth/sessions'),
  savePhoto: (photo) => {
    const form = new FormData();
    form.append('photo', photo, 'photo.jpg');
    return api.put('/users/me/photo', form).then((d) => d.user);
  },
  removePhoto: () => api.delete('/users/me/photo').then((d) => d.user),
};
