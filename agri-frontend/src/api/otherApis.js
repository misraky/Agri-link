import { apiRequest, apiFetchBlob } from './httpClient';

export const contactApi = {
  submit: (data, signal) => apiRequest('/api/contact', { method: 'POST', body: data, signal }),
};

export const notificationApi = {
  list: (token, unreadOnly = false, signal) =>
    apiRequest(`/api/notifications?unreadOnly=${unreadOnly}`, { token, signal }),
  unreadCount: (token, signal) => apiRequest('/api/notifications/unread-count', { token, signal }),
  markRead: (token, id) => apiRequest(`/api/notifications/${id}/read`, { method: 'PATCH', token }),
  markAllRead: (token) => apiRequest('/api/notifications/read-all', { method: 'PATCH', token }),
  remove: (token, id) => apiRequest(`/api/notifications/${id}`, { method: 'DELETE', token }),
};

export const reportApi = {
  sales: (token, { groupBy = 'category', from, to } = {}, signal) => {
    const qs = new URLSearchParams({ groupBy });
    if (from) qs.set('from', from);
    if (to) qs.set('to', to);
    return apiRequest(`/api/reports/sales?${qs.toString()}`, { token, signal });
  },
  ordersByStatus: (token, { from, to } = {}, signal) => {
    const qs = new URLSearchParams();
    if (from) qs.set('from', from);
    if (to) qs.set('to', to);
    return apiRequest(`/api/reports/orders-by-status?${qs.toString()}`, { token, signal });
  },
  exportCsv: (token, reportName, { groupBy = 'category', from, to } = {}) => {
    const qs = new URLSearchParams();
    if (reportName === 'sales') qs.set('groupBy', groupBy);
    if (from) qs.set('from', from);
    if (to) qs.set('to', to);
    return apiFetchBlob(`/api/reports/${reportName}/export?${qs.toString()}`, { token });
  },
};

export const adminApi = {
  listUsers: (token, signal) => apiRequest('/api/admin/users', { token, signal }),
  updateUserStatus: (token, id, status) =>
    apiRequest(`/api/admin/users/${id}/status`, { method: 'PATCH', token, body: { status } }),
  updateUserRole: (token, id, role) =>
    apiRequest(`/api/admin/users/${id}/role`, { method: 'PATCH', token, body: { role } }),
  createCategory: (token, data) => apiRequest('/api/admin/categories', { method: 'POST', token, body: data }),
  updateCategory: (token, id, data) => apiRequest(`/api/admin/categories/${id}`, { method: 'PUT', token, body: data }),
  deleteCategory: (token, id) => apiRequest(`/api/admin/categories/${id}`, { method: 'DELETE', token }),
  hiddenProducts: (token, page = 0, signal) =>
    apiRequest(`/api/admin/products?status=HIDDEN&page=${page}&size=20`, { token, signal }),
  hideProduct: (token, id) => apiRequest(`/api/admin/products/${id}/hide`, { method: 'PATCH', token }),
  restoreProduct: (token, id) => apiRequest(`/api/admin/products/${id}/restore`, { method: 'PATCH', token }),
  audit: (token, page = 0, signal) => apiRequest(`/api/admin/audit?page=${page}&size=20`, { token, signal }),
  summary: (token, signal) => apiRequest('/api/admin/summary', { token, signal }),
};
