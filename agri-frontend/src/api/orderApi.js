import { apiRequest } from './httpClient';

export const orderApi = {
  placeOrder: (token, data) => apiRequest('/api/orders', { method: 'POST', token, body: data }),
  list: (token, status, signal) => {
    const qs = status ? `?status=${encodeURIComponent(status)}` : '';
    return apiRequest(`/api/orders${qs}`, { token, signal });
  },
  getById: (token, id, signal) => apiRequest(`/api/orders/${id}`, { token, signal }),
  history: (token, id, signal) => apiRequest(`/api/orders/${id}/history`, { token, signal }),
  transition: (token, id, targetStatus, reason) =>
    apiRequest(`/api/orders/${id}/status`, { method: 'PATCH', token, body: { targetStatus, reason } }),
  remove: (token, id) => apiRequest(`/api/orders/${id}`, { method: 'DELETE', token }),
};
