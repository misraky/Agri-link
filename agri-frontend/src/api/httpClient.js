export const API_BASE = import.meta.env.VITE_API_BASE_URL ?? '';

let unauthorizedHandler = null;

export function setUnauthorizedHandler(fn) {
  unauthorizedHandler = fn;
}

export class ApiClientError extends Error {
  constructor({ status, code, message, fieldErrors = [], requestId }) {
    super(message || 'Request failed');
    this.status = status;
    this.code = code || 'API_ERROR';
    this.fieldErrors = fieldErrors;
    this.requestId = requestId;
  }
}

export async function apiRequest(path, { method = 'GET', body, token, signal, timeoutMs = 15000 } = {}) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  if (signal) {
    if (signal.aborted) controller.abort();
    else signal.addEventListener('abort', () => controller.abort(), { once: true });
  }

  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;
  if (body !== undefined && !isFormData) {
    headers['Content-Type'] = 'application/json';
  }

  try {
    const res = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      signal: controller.signal,
      body: body !== undefined ? (isFormData ? body : JSON.stringify(body)) : undefined,
    });

    if (!res.ok) {
      let payload = null;
      try {
        payload = await res.json();
      } catch {
        payload = null;
      }
      if (res.status === 401 && unauthorizedHandler && !path.startsWith('/api/auth/login')) {
        unauthorizedHandler();
      }
      throw new ApiClientError({
        status: res.status,
        code: payload?.code || `HTTP_${res.status}`,
        message: payload?.message || `Server returned status ${res.status}`,
        fieldErrors: payload?.fieldErrors || [],
        requestId: payload?.requestId,
      });
    }

    if (res.status === 204) return null;
    return await res.json();
  } catch (err) {
    if (err instanceof ApiClientError) throw err;
    if (err?.name === 'AbortError') {
      throw new ApiClientError({ status: 0, code: 'REQUEST_ABORTED', message: 'Request timed out or was cancelled.' });
    }
    throw new ApiClientError({ status: 0, code: 'NETWORK_ERROR', message: 'Cannot reach the AgriLink backend server.' });
  } finally {
    clearTimeout(timeoutId);
  }
}

export async function apiFetchBlob(path, { token, signal } = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    signal,
  });
  if (!res.ok) {
    throw new ApiClientError({ status: res.status, code: `HTTP_${res.status}`, message: 'Download failed.' });
  }
  return res.blob();
}
