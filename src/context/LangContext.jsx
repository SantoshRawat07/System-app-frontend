import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { translations } from '../translations';

const Ctx = createContext(null);

export function LangProvider({ children }) {
  const [lang, setLangState] = useState(() => localStorage.getItem('nrk_lang') || 'ne');
  const setLang = useCallback((l) => { setLangState(l); localStorage.setItem('nrk_lang', l); }, []);
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);

  const t = useCallback((path) => {
    const get = (l) => path.split('.').reduce((o, k) => (o ? o[k] : undefined), translations[l]);
    return get(lang) ?? get('en') ?? path;
  }, [lang]);
  // Pick the active language from a { ne, en } object (falls back to the other language if empty).
  const pick = useCallback((v) => {
    if (v == null) return '';
    if (typeof v === 'string') return v;
    return v[lang] || v[lang === 'ne' ? 'en' : 'ne'] || '';
  }, [lang]);
  // For DB documents with xxxEn / xxxNe fields.
  const field = useCallback((o, base) => (o ? o[base + (lang === 'ne' ? 'Ne' : 'En')] || o[base + (lang === 'ne' ? 'En' : 'Ne')] || '' : ''), [lang]);

  const value = useMemo(() => ({ lang, setLang, t, pick, field }), [lang, setLang, t, pick, field]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
export const useLang = () => useContext(Ctx);
