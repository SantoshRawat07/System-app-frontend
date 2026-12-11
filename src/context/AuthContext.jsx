import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api, { tokenStore } from '../services/api';

const Ctx = createContext(null);

// Three independent sessions: customer, staff and admin.
export function AuthProvider({ children }) {
  const [customer, setCustomer] = useState(null);
  const [admin, setAdmin] = useState(null);
  const [staff, setStaff] = useState(null);
  const [member, setMember] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    (async () => {
      await Promise.all([
        tokenStore.get('customer') ? api.get('/customer/me').then((r) => setCustomer(r.data.customer)).catch(() => {}) : null,
        tokenStore.get('admin') ? api.get('/admin/me').then((r) => setAdmin(r.data.admin)).catch(() => {}) : null,
        tokenStore.get('member') ? api.get('/member/me').then((r) => setMember(r.data.member)).catch(() => {}) : null,
        tokenStore.get('staff') ? api.get('/staff/me').then((r) => setStaff(r.data.staff)).catch(() => {}) : null,
      ]);
      setReady(true);
    })();
    const onUnauth = (e) => (e.detail === 'admin' ? setAdmin(null) : e.detail === 'staff' ? setStaff(null) : e.detail === 'member' ? setMember(null) : setCustomer(null));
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
  const loginStaff = useCallback(async (identifier, password, remember) => {
    const { data } = await api.post('/auth/staff/login', { identifier, password, remember });
    tokenStore.set('staff', data.token, remember); setStaff(data.staff); return data.staff;
  }, []);
  const loginMember = useCallback(async (identifier, password, remember) => {
    const { data } = await api.post('/auth/member/login', { identifier, password, remember });
    tokenStore.set('member', data.token, remember); setMember(data.member); return data.member;
  }, []);
  const logoutMember = useCallback(() => { tokenStore.clear('member'); setMember(null); }, []);
  const logoutStaff = useCallback(() => { tokenStore.clear('staff'); setStaff(null); }, []);
  const logoutCustomer = useCallback(() => { tokenStore.clear('customer'); setCustomer(null); }, []);
  const logoutAdmin = useCallback(() => { tokenStore.clear('admin'); setAdmin(null); }, []);

  return (
    <Ctx.Provider value={{ customer, setCustomer, admin, setAdmin, staff, member, loginMember, logoutMember, ready, loginCustomer, registerCustomer, loginAdmin, loginStaff, logoutCustomer, logoutAdmin, logoutStaff }}>
      {children}
    </Ctx.Provider>
  );
}
export const useAuth = () => useContext(Ctx);
