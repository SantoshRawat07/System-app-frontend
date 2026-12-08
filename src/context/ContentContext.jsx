import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api from '../services/api';

const Ctx = createContext(null);

export function ContentProvider({ children }) {
  const [content, setContent] = useState(null);
  const [error, setError] = useState(false);
  const refresh = useCallback(async () => {
    try { const { data } = await api.get('/public/content'); setContent(data.content); setError(false); } catch { setError(true); }
  }, []);
  useEffect(() => { refresh(); }, [refresh]);
  return <Ctx.Provider value={{ content, error, refresh, setContent }}>{children}</Ctx.Provider>;
}
export const useContent = () => useContext(Ctx);
