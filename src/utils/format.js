export const fmtDate = (d, lang = 'en') => (d ? new Date(d).toLocaleDateString(lang === 'ne' ? 'ne-NP' : 'en-GB', { year: 'numeric', month: 'short', day: 'numeric' }) : '—');
export const fmtDateTime = (d, lang = 'en') => (d ? new Date(d).toLocaleString(lang === 'ne' ? 'ne-NP' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short' }) : '—');
export const initials = (n = '') => n.split(/\s+/).filter(Boolean).slice(0, 2).map((s) => s[0]).join('').toUpperCase();
export const toInputDate = (d) => (d ? new Date(d).toISOString().slice(0, 10) : '');

// Map server field errors (English) onto react-hook-form fields with translations.
export function applyServerErrors(err, setError, t) {
  const details = err?.response?.data?.details;
  if (!details || typeof details !== 'object') return false;
  Object.entries(details).forEach(([f, m]) => {
    let msg = m;
    if (/already registered/i.test(m)) msg = f === 'email' ? t('validation.emailExists') : f === 'phone' ? t('validation.phoneExists') : m;
    setError(f, { type: 'server', message: msg });
  });
  return true;
}

export const PHONE_RE = /^[0-9]{10}$/; // exactly 10 digits
export const digits10 = (e) => { e.target.value = e.target.value.replace(/[^0-9]/g, '').slice(0, 10); };
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Money: Rs 1,25,000.50 (Indian digit grouping, as used in Nepal); no trailing .00.
export const fmtMoney = (n, lang = 'en') => `${lang === 'ne' ? 'रु' : 'Rs'} ${Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
// Fills {name} placeholders in a translated sentence.
export const fill = (text, vars) => Object.entries(vars).reduce((s, [k, v]) => s.split(`{${k}}`).join(String(v)), text);
