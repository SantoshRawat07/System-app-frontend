import { useEffect, useRef, useState } from 'react';
import { Check, Search, X } from 'lucide-react';
import { useLang } from '../context/LangContext';
import { useDebounce } from '../hooks/useApi';
import api from '../services/api';
import { Avatar, Spinner } from './ui';

// Search a customer by number, name or phone. `scope` decides which API is used (staff or admin).
export default function CustomerPicker({ scope, value, onChange, autoFocus }) {
  const { t } = useLang();
  const [q, setQ] = useState('');
  const dq = useDebounce(q);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const seq = useRef(0);

  useEffect(() => {
    const term = dq.trim();
    if (term.length < 2) { setItems([]); return; }
    const mine = ++seq.current;
    setLoading(true);
    api.get(`/${scope}/customers`, { params: scope === 'admin' ? { q: term, limit: 8, status: 'active' } : { q: term } })
      .then((r) => { if (mine === seq.current) setItems(r.data.items); })
      .catch(() => { if (mine === seq.current) setItems([]); })
      .finally(() => { if (mine === seq.current) setLoading(false); });
  }, [dq, scope]);

  if (value) {
    return (
      <div className="flex items-center gap-3 rounded-2xl border border-brand-200 bg-brand-50 p-3">
        <Avatar src={value.photo} name={value.fullName} size="h-11 w-11" />
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold text-brand-900">{value.fullName}</p>
          <p className="truncate text-xs text-gray-600"><span className="font-mono font-semibold text-brand-700">{value.customerNo}</span>{value.phone ? ` · ${value.phone}` : ''}</p>
          <p className="truncate text-xs text-gray-500">{value.memberId?.fullName ? `${t('staff.viaMember')}: ${value.memberId.fullName}` : value.referredBy ? `${t('admin.viaCustomer')}: ${value.referredBy.fullName} (${value.referredBy.customerNo})` : t('staff.independent')}</p>
        </div>
        <button type="button" onClick={() => { onChange(null); setQ(''); }} className="btn btn-outline btn-sm shrink-0"><X className="h-4 w-4" />{t('staff.change')}</button>
      </div>
    );
  }
  return (
    <div>
      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
        <input value={q} onChange={(e) => setQ(e.target.value)} autoFocus={autoFocus} autoComplete="off" inputMode="search" className="input pl-10" placeholder={t('staff.findHint')} aria-label={t('staff.findCustomer')} />
        {loading && <Spinner className="absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-600" />}
      </div>
      {q.trim().length >= 2 && !loading && items.length === 0 && <p className="mt-3 text-center text-sm text-gray-500">{t('staff.noResults')}</p>}
      {items.length > 0 && (
        <ul className="mt-2 divide-y divide-gray-100 overflow-hidden rounded-2xl border border-brand-100 bg-white" role="listbox">
          {items.map((c) => (
            <li key={c._id}>
              <button type="button" onClick={() => onChange(c)} className="flex min-h-14 w-full items-center gap-3 px-3 py-2.5 text-left hover:bg-brand-50">
                <Avatar src={c.photo} name={c.fullName} size="h-10 w-10" />
                <span className="min-w-0 flex-1"><span className="block truncate font-medium text-gray-900">{c.fullName}</span><span className="block truncate text-xs text-gray-500"><span className="font-mono font-semibold text-brand-700">{c.customerNo}</span>{c.phone ? ` · ${c.phone}` : ''}</span></span>
                <Check className="h-4 w-4 text-transparent" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
