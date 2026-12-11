import axios from 'axios';

// The live site talks to the backend on Render; VITE_API_ORIGIN overrides it. In development Vite proxies to localhost.
export const API_ORIGIN = (import.meta.env.VITE_API_ORIGIN || (import.meta.env.PROD ? 'https://system-app-backend0.onrender.com' : '')).replace(/\/+$/, '');
export const assetUrl = (p) => (!p ? '' : /^https?:/.test(p) ? p : `${API_ORIGIN}${p}`);

const api = axios.create({ baseURL: `${API_ORIGIN}/api`, timeout: 20000 });

export const tokenStore = {
  get: (scope) => localStorage.getItem(`nrk_${scope}_token`) || sessionStorage.getItem(`nrk_${scope}_token`),
  set: (scope, token, remember) => {
    localStorage.removeItem(`nrk_${scope}_token`); sessionStorage.removeItem(`nrk_${scope}_token`);
    (remember ? localStorage : sessionStorage).setItem(`nrk_${scope}_token`, token);
  },
  clear: (scope) => { localStorage.removeItem(`nrk_${scope}_token`); sessionStorage.removeItem(`nrk_${scope}_token`); },
};

// Attach the right token: /admin/* uses the admin token, /staff/* the staff token, /customer/* the customer token.
const scopeOf = (url) => (url.startsWith('/admin') ? 'admin' : url.startsWith('/staff') ? 'staff' : url.startsWith('/member') ? 'member' : url.startsWith('/customer') ? 'customer' : null);
api.interceptors.request.use((cfg) => {
  const scope = scopeOf(cfg.url);
  if (scope) { const t = tokenStore.get(scope); if (t) cfg.headers.Authorization = `Bearer ${t}`; }
  return cfg;
});
api.interceptors.response.use((r) => r, (err) => {
  const url = err.config?.url || '';
  if (err.response?.status === 401 && scopeOf(url)) {
    const scope = scopeOf(url);
    tokenStore.clear(scope);
    window.dispatchEvent(new CustomEvent('nrk:unauthorized', { detail: scope }));
  }
  return Promise.reject(err);
});

export const errMsg = (err, fallback) => err?.response?.data?.message || (err?.code === 'ERR_NETWORK' ? 'Cannot reach the server' : fallback);

// Convert an object into FormData (skips undefined/null; files appended as-is).
export const toFormData = (obj) => {
  const fd = new FormData();
  Object.entries(obj).forEach(([k, v]) => { if (v !== undefined && v !== null) fd.append(k, v instanceof File ? v : String(v)); });
  return fd;
};

export default api;
