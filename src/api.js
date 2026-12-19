const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://100.91.202.1/api').replace(/\/$/, '');
const TOKEN_KEY = 'pos_api_token';

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = token => token ? localStorage.setItem(TOKEN_KEY, token) : localStorage.removeItem(TOKEN_KEY);

export async function request(path, options = {}) {
  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;
  const headers = { Accept: 'application/json', ...(options.body && !isFormData ? { 'Content-Type': 'application/json' } : {}), ...options.headers };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  let response;
  try { response = await fetch(`${API_BASE_URL}${path}`, { ...options, headers }); }
  catch { throw new Error(`Cannot reach the POS API at ${API_BASE_URL}. Check the API URL, network, and CORS settings.`); }
  if (response.status === 401) { setToken(null); window.dispatchEvent(new Event('pos:unauthorized')); }
  if (response.status === 204) return null;
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const validation = data.errors && Object.values(data.errors).flat()[0];
    throw new Error(validation || data.message || `Request failed (${response.status}).`);
  }
  return data;
}

export async function login(email, password) {
  const data = await request('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
  setToken(data.token);
  return data.user;
}
export const logout = () => request('/auth/logout', { method: 'POST' }).finally(() => setToken(null));
export const currentUser = () => request('/auth/me');
export async function list(path) {
  const data = await request(path);
  return data.data || data;
}
export const create = (path, values) => request(path, { method: 'POST', body: JSON.stringify(values) });
export const update = (path, id, values) => request(`${path}/${id}`, { method: 'PUT', body: JSON.stringify(values) });
export const remove = (path, id) => request(`${path}/${id}`, { method: 'DELETE' });
export async function uploadImage(file, type) {
  const body = new FormData();
  body.append('image', file);
  body.append('type', type);
  return request('/media/image', { method: 'POST', body });
}
export { API_BASE_URL };
