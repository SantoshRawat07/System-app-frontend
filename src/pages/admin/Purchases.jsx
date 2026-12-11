import { useState } from 'react';
import { Plus, Receipt, Search } from 'lucide-react';
import { useLang } from '../../context/LangContext';
import { useToast } from '../../context/ToastContext';
import { useDebounce, useFetch } from '../../hooks/useApi';
import api, { errMsg } from '../../services/api';
import { EmptyState, ErrorState, Field, Modal, PageLoader, Pagination, Spinner } from '../../components/ui';
import CustomerPicker from '../../components/CustomerPicker';
import PurchaseForm from '../../components/PurchaseForm';
import PurchaseList from '../../components/PurchaseList';
import { fmtMoney } from '../../utils/format';

export default function Purchases() {
  const { t, lang } = useLang();
  const toast = useToast();
  const [f, setF] = useState({ q: '', staffId: '', status: '', from: '', to: '' });
  const [page, setPage] = useState(1);
  const dq = useDebounce(f.q);
  const set = (k) => (e) => { setF((x) => ({ ...x, [k]: e.target.value })); setPage(1); };
  const staff = useFetch('/admin/staff');
  const { data, loading, error, reload } = useFetch('/admin/purchases', { q: dq || undefined, staffId: f.staffId || undefined, status: f.status || undefined, from: f.from || undefined, to: f.to || undefined, page, limit: 15 });
  const [adding, setAdding] = useState(false);
  const [customer, setCustomer] = useState(null);
  const [voiding, setVoiding] = useState(null);
  const [reason, setReason] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const closeAdd = () => { setAdding(false); setCustomer(null); };
  const openVoid = (p) => { setVoiding(p); setReason(''); setErr(''); };
  const doVoid = async () => {
    if (reason.trim().length < 3) { setErr(t('validation.required')); return; }
    setBusy(true); setErr('');
    try { await api.post(`/admin/purchases/${voiding._id}/void`, { reason: reason.trim() }); toast.success(t('common.saved')); setVoiding(null); reload(); }
    catch (e) { setErr(errMsg(e, t('common.errorGeneric'))); } finally { setBusy(false); }
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-[1fr_11rem_9rem_9rem_9rem_auto]">
        <div className="relative col-span-2 lg:col-span-1"><Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" /><input value={f.q} onChange={set('q')} placeholder={t('purch.searchPlaceholder')} className="input pl-10" aria-label={t('common.search')} /></div>
        <select value={f.staffId} onChange={set('staffId')} className="input" aria-label={t('admin.staff')}><option value="">{t('purch.allStaff')}</option>{(staff.data?.items || []).map((s) => <option key={s._id} value={s._id}>{s.fullName}</option>)}</select>
        <select value={f.status} onChange={set('status')} className="input" aria-label={t('common.status')}><option value="">{t('bonus.allStatus')}</option><option value="active">{t('purch.statusActive')}</option><option value="void">{t('purch.statusVoid')}</option></select>
        <input type="date" value={f.from} onChange={set('from')} className="input" aria-label={t('purch.from')} title={t('purch.from')} />
        <input type="date" value={f.to} onChange={set('to')} className="input" aria-label={t('purch.to')} title={t('purch.to')} />
        <button className="btn btn-primary col-span-2 lg:col-span-1" onClick={() => setAdding(true)}><Plus className="h-4 w-4" />{t('purch.newPurchase')}</button>
      </div>

      <div className="card overflow-hidden p-4 sm:p-5">
        {data && (
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-brand-50 px-3 py-2 text-sm">
            <span className="text-gray-600">{t('purch.listTotal')}:</span>
            <span><b className="text-brand-900">{fmtMoney(data.totals.amount, lang)}</b> · {t('bonus.bonusOf')} <b className="text-brand-700">{fmtMoney(data.totals.bonus, lang)}</b></span>
          </div>
        )}
        {loading && !data ? <PageLoader /> : error ? <ErrorState onRetry={reload} /> : !data.items.length ? <EmptyState icon={Receipt} title={t('purch.empty')} /> : (<>
          <PurchaseList items={data.items} scope="admin" showBonus showStaff showCustomer
            actions={(p) => p.status === 'active' && <button type="button" className="btn btn-outline btn-sm text-red-600" onClick={() => openVoid(p)}>{t('purch.voidBtn')}</button>} />
          <Pagination page={data.page} pages={data.pages} total={data.total} onPage={setPage} />
        </>)}
      </div>

      <Modal open={adding} onClose={closeAdd} wide title={t('purch.newPurchase')}>
        <div className="space-y-5">
          <CustomerPicker scope="admin" value={customer} onChange={setCustomer} autoFocus />
          {customer && <PurchaseForm key={customer._id} scope="admin" customer={customer} onSaved={() => { reload(); closeAdd(); }} />}
        </div>
      </Modal>

      <Modal open={!!voiding} onClose={() => !busy && setVoiding(null)} title={t('purch.voidTitle')}
        footer={<><button className="btn btn-outline" onClick={() => setVoiding(null)} disabled={busy}>{t('common.cancel')}</button><button className="btn btn-danger" onClick={doVoid} disabled={busy}>{busy && <Spinner className="h-4 w-4" />}{t('purch.voidBtn')}</button></>}>
        <p className="mb-3 text-sm text-gray-600">{t('purch.voidMsg')}</p>
        <Field label={t('purch.voidReason')} error={err}><textarea rows={3} maxLength={200} className={`input ${err ? 'input-error' : ''}`} value={reason} onChange={(e) => setReason(e.target.value)} /></Field>
      </Modal>
    </div>
  );
}
