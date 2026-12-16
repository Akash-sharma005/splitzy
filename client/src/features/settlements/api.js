import { api } from '../../lib/apiClient.js';

const base = (groupId) => `/groups/${groupId}/settlements`;

export const settlementsApi = {
  payInfo: (groupId, to) => api.get(`${base(groupId)}/pay-info`, { to }),
  create: (groupId, body) => api.post(base(groupId), body),
  list: (groupId, params) => api.getPage(base(groupId), params),
  confirm: (groupId, id) => api.post(`${base(groupId)}/${id}/confirm`),
  reject: (groupId, id) => api.post(`${base(groupId)}/${id}/reject`),
  cancel: (groupId, id) => api.delete(`${base(groupId)}/${id}`),
  pendingForMe: () => api.get('/settlements/pending'),
};
