import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api, { tokenStore } from '../services/api';

const Ctx = createContext(null);

// Two independent sessions: customer and admin.
export function AuthProvider({ children }) {
  const [customer, setCustomer] = useState(null);
  const [admin, setAdmin] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    (async () => {
      await Promise.all([
        tokenStore.get('customer') ? api.get('/customer/me').then((r) => setCustomer(r.data.customer)).catch(() => {}) : null,
        tokenStore.get('admin') ? api.get('/admin/me').then((r) => setAdmin(r.data.admin)).catch(() => {}) : null,
      ]);
      setReady(true);
    })();
    const onUnauth = (e) => (e.detail === 'admin' ? setAdmin(null) : setCustomer(null));
    window.addEventListener('nrk:unauthorized', onUnauth);
    return () => window.removeEventListener('nrk:unauthorized', onUnauth);
  }, []);

  const loginCustomer = useCallback(async (identifier, password, remember) => {
    const { data } = await api.post('/auth/customer/login', { identifier, password, remember });
    tokenStore.set('customer', data.token, remember); setCustomer(data.customer); return data.customer;
  }, []);
  const registerCustomer = useCallback(async (formData) => {
    const { data } = await api.post('/auth/customer/register', formData);
    tokenStore.set('customer', data.token, false); setCustomer(data.customer); return data.customer;
  }, []);
  const loginAdmin = useCallback(async (identifier, password, remember) => {
    const { data } = await api.post('/auth/admin/login', { identifier, password, remember });
    tokenStore.set('admin', data.token, remember); setAdmin(data.admin); return data.admin;
  }, []);
  const logoutCustomer = useCallback(() => { tokenStore.clear('customer'); setCustomer(null); }, []);
  const logoutAdmin = useCallback(() => { tokenStore.clear('admin'); setAdmin(null); }, []);

  return (
    <Ctx.Provider value={{ customer, setCustomer, admin, setAdmin, ready, loginCustomer, registerCustomer, loginAdmin, logoutCustomer, logoutAdmin }}>
      {children}
    </Ctx.Provider>
  );
}
export const useAuth = () => useContext(Ctx);
