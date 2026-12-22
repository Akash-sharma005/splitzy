import { api } from '../../lib/apiClient.js';

const base = (groupId) => `/groups/${groupId}/expenses`;

export const expensesApi = {
  list: (groupId, params) => api.getPage(base(groupId), params),
  recent: () => api.get('/expenses', { limit: 5 }), // from all my groups
  get: (groupId, id) => api.get(`${base(groupId)}/${id}`),
  create: (groupId, body) => api.post(base(groupId), body),
  update: (groupId, id, body) => api.patch(`${base(groupId)}/${id}`, body), // body must include `version`
  remove: (groupId, id) => api.delete(`${base(groupId)}/${id}`),
  restore: (groupId, id) => api.post(`${base(groupId)}/${id}/restore`),
  history: (groupId, id) => api.get(`${base(groupId)}/${id}/history`),
  uploadBill: (groupId, id, file) => {
    const form = new FormData();
    form.append('bill', file);
    return api.post(`${base(groupId)}/${id}/bill`, form);
  },
  removeBill: (groupId, id) => api.delete(`${base(groupId)}/${id}/bill`),
};
