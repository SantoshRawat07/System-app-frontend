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

export const PHONE_RE = /^\+?[0-9\s-]{7,15}$/;
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
