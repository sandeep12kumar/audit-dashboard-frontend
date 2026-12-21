// Live: the API Gateway address, set as VITE_API_URL when building.
// Local: empty, so requests go to /api and Vite passes them to port 4000.
const API_BASE = `${(import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '')}/api`;

const TOKEN_KEY = 'audit_token';
const USER_KEY = 'audit_user';

// sessionStorage: the login ends when the browser tab/window is closed.
export const session = {
  get token() { return sessionStorage.getItem(TOKEN_KEY); },
  get user() {
    try { return JSON.parse(sessionStorage.getItem(USER_KEY)); } catch { return null; }
  },
  save(token, user) {
    sessionStorage.setItem(TOKEN_KEY, token);
    sessionStorage.setItem(USER_KEY, JSON.stringify(user));
  },
  clear() {
    sessionStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(USER_KEY);
  },
};

let onUnauthorized = () => {};
export function setUnauthorizedHandler(fn) { onUnauthorized = fn; }

export class ApiError extends Error {
  constructor(message, status) { super(message); this.status = status; }
}

async function request(path, { method = 'GET', body, raw = false } = {}) {
  const headers = {};
  if (session.token) headers.Authorization = `Bearer ${session.token}`;
  if (body) headers['Content-Type'] = 'application/json';
  let res;
  try {
    res = await fetch(`${API_BASE}${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined });
  } catch {
    throw new ApiError('Cannot reach the server. Please try again.', 0);
  }
  if (res.status === 401 && path !== '/auth/login') {
    onUnauthorized();
  }
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try { message = (await res.json()).message || message; } catch { /* not JSON */ }
    throw new ApiError(message, res.status);
  }
  return raw ? res : res.json();
}

export function toQuery(params) {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== '' && v !== 'all') q.set(k, v);
  }
  const s = q.toString();
  return s ? `?${s}` : '';
}

export const api = {
  login: (username, password) => request('/auth/login', { method: 'POST', body: { username, password } }),
  meta: (kind) => request(`/${kind}/meta`),
  list: (kind, params) => request(`/${kind}${toQuery(params)}`),
  kycEsign: (id) => request(`/kyc/${id}/esign-pdf`),
  rekycDoc: (id, doc) => request(`/rekyc/${id}/documents/${doc}`),
  async exportCsv(kind, params) {
    const res = await request(`/${kind}/export${toQuery(params)}`, { raw: true });
    const blob = await res.blob();
    const name = /filename="([^"]+)"/.exec(res.headers.get('Content-Disposition') || '')?.[1] || `${kind}.csv`;
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  },
};
