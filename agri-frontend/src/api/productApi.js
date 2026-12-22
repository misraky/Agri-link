import { API_BASE, apiRequest, apiFetchBlob } from './httpClient';

export const productApi = {
  listCategories: (token, includeInactive = false) =>
    apiRequest(`/api/categories?includeInactive=${includeInactive}`, { token }),
  search: (token, params = {}, signal) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') qs.set(k, String(v));
    });
    return apiRequest(`/api/products?${qs.toString()}`, { token, signal });
  },
  getById: (token, id, signal) => apiRequest(`/api/products/${id}`, { token, signal }),
  lowStock: (token, signal) => apiRequest('/api/products/mine/low-stock', { token, signal }),
  create: (token, data) => apiRequest('/api/products', { method: 'POST', token, body: data }),
  update: (token, id, data) => apiRequest(`/api/products/${id}`, { method: 'PUT', token, body: data }),
  hide: (token, id) => apiRequest(`/api/products/${id}`, { method: 'DELETE', token }),
  restore: (token, id) => apiRequest(`/api/products/${id}/restore`, { method: 'PATCH', token }),
  uploadImage: (token, productId, file) => {
    const fd = new FormData();
    fd.append('file', file);
    return apiRequest(`/api/products/${productId}/images`, { method: 'POST', token, body: fd });
  },
  replaceImage: (token, productId, imageId, file) => {
    const fd = new FormData();
    fd.append('file', file);
    return apiRequest(`/api/products/${productId}/images/${imageId}`, { method: 'PUT', token, body: fd });
  },
  deleteImage: (token, productId, imageId) =>
    apiRequest(`/api/products/${productId}/images/${imageId}`, { method: 'DELETE', token }),
  fetchImageBlob: (token, imageId, signal) => apiFetchBlob(`/api/images/${imageId}`, { token, signal }),
  imageUrl: (imageId) => `${API_BASE}/api/images/${imageId}`,
  importCsv: (token, file) => {
    const fd = new FormData();
    fd.append('file', file);
    return apiRequest('/api/products/import', { method: 'POST', token, body: fd });
  },
};
