import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Banknote, CheckCircle2, Coins, Lock, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useLang } from '../../context/LangContext';
import { useToast } from '../../context/ToastContext';
import { useDebounce, useFetch } from '../../hooks/useApi';
import api, { errMsg } from '../../services/api';
import { Badge, ConfirmDialog, EmptyState, ErrorState, Field, Modal, PageLoader, Pagination, Spinner } from '../../components/ui';
import { EMAIL_RE, PHONE_RE, applyServerErrors, fmtDate, fmtMoney, toInputDate } from '../../utils/format';

const COLOR = { pending: 'amber', active: 'green', closed: 'gray' };

function InvestorForm({ investor, onClose, onSaved }) {
  const { t } = useLang();
  const toast = useToast();
  const members = useFetch('/admin/members', { limit: 200 });
  const isNew = investor && !investor._id;
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm({
    values: investor ? { fullName: investor.fullName || '', phone: investor.phone || '', email: investor.email || '', address: investor.address || '', amount: investor.amount ?? 0, investedAt: toInputDate(investor.investedAt || new Date()), note: investor.note || '', broughtBy: investor.broughtBy?._id || investor.broughtBy || '', status: investor.status || 'active' } : undefined,
  });
  const E = (k) => errors[k]?.message;
  const submit = async (v) => {
    try {
      const body = { ...v, amount: Number(v.amount) || 0 };
      if (isNew) await api.post('/admin/investors', body); else await api.put(`/admin/investors/${investor._id}`, body);
      toast.success(t('common.saved')); onSaved();
    } catch (e) { if (!applyServerErrors(e, setError, t)) toast.error(errMsg(e, t('common.errorGeneric'))); }
  };
  return (
    <Modal open={!!investor} wide onClose={onClose} title={isNew ? t('inv.add') : t('common.edit')}
      footer={<><button className="btn btn-outline" onClick={onClose}>{t('common.cancel')}</button><button form="inv-admin" className="btn btn-primary" disabled={isSubmitting}>{isSubmitting && <Spinner className="h-4 w-4" />}{isSubmitting ? t('common.saving') : t('common.save')}</button></>}>
      {investor && (
        <form id="inv-admin" onSubmit={handleSubmit(submit)} noValidate className="grid gap-4 sm:grid-cols-2">
          <Field label={t('common.fullName')} error={E('fullName')} className="sm:col-span-2"><input className={`input ${E('fullName') ? 'input-error' : ''}`} {...register('fullName', { required: t('validation.required') })} /></Field>
          <Field label={t('common.phone')} error={E('phone')} optional><input type="tel" className="input" {...register('phone', { validate: (v) => !v || PHONE_RE.test(v) || t('validation.phone') })} /></Field>
          <Field label={t('common.email')} error={E('email')} optional><input type="email" className="input" {...register('email', { validate: (v) => !v || EMAIL_RE.test(v) || t('validation.email') })} /></Field>
          <Field label={t('inv.amount')} error={E('amount')}><input type="number" min="0" step="any" className="input" {...register('amount', { required: t('validation.required') })} /></Field>
          <Field label={t('inv.date')}><input type="date" className="input" {...register('investedAt')} /></Field>
          <Field label={t('inv.broughtBy')} error={E('broughtBy')}>
            <select className={`input ${E('broughtBy') ? 'input-error' : ''}`} {...register('broughtBy', { required: t('validation.required') })}>
              <option value="">—</option>{(members.data?.items || []).map((m) => <option key={m._id} value={m._id}>{m.fullName} ({m.memberCode})</option>)}
            </select>
          </Field>
          <Field label={t('common.status')}><select className="input" {...register('status')}><option value="pending">{t('inv.st_pending')}</option><option value="active">{t('inv.st_active')}</option><option value="closed">{t('inv.st_closed')}</option></select></Field>
          <Field label={t('common.address')} optional className="sm:col-span-2"><input className="input" {...register('address')} /></Field>
          <Field label={t('sav.note')} optional className="sm:col-span-2"><textarea rows={2} maxLength={500} className="input" {...register('note')} /></Field>
        </form>
      )}
    </Modal>
  );
}

function Payouts({ investor, onClose, onChanged }) {
  const { t, lang } = useLang();
  const toast = useToast();
  const list = useFetch(investor ? `/admin/investors/${investor._id}/payouts` : null);
  const { register, handleSubmit, reset, setError, formState: { errors, isSubmitting } } = useForm({ defaultValues: { amount: '', paidAt: toInputDate(new Date()), note: '' } });
  const submit = async (v) => {
    try { await api.post(`/admin/investors/${investor._id}/payouts`, { amount: Number(v.amount), paidAt: v.paidAt, note: v.note }); toast.success(t('common.saved')); reset({ amount: '', paidAt: toInputDate(new Date()), note: '' }); list.reload(); onChanged(); }
    catch (e) { if (!applyServerErrors(e, setError, t)) toast.error(errMsg(e, t('common.errorGeneric'))); }
  };
  return (
    <Modal open={!!investor} wide onClose={onClose} title={`${t('inv.profitTitle')} — ${investor?.fullName || ''}`}>
      {investor && (<div className="space-y-4">
        {investor.status === 'active' ? (
          <form onSubmit={handleSubmit(submit)} noValidate className="grid gap-3 rounded-xl bg-brand-50/60 p-3 sm:grid-cols-4">
            <Field label={t('inv.profitAmount')} error={errors.amount?.message}><input type="number" min="0.01" step="any" className="input" {...register('amount', { required: t('validation.required') })} /></Field>
            <Field label={t('inv.date')}><input type="date" className="input" {...register('paidAt')} /></Field>
            <Field label={t('sav.note')} optional><input className="input" {...register('note')} /></Field>
            <div className="flex items-end"><button className="btn btn-primary w-full" disabled={isSubmitting}>{isSubmitting && <Spinner className="h-4 w-4" />}{t('common.save')}</button></div>
          </form>
        ) : <p className="rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-800">{t('inv.confirmFirst')}</p>}
        {!list.data ? <PageLoader /> : !list.data.items.length ? <EmptyState icon={Coins} title={t('inv.noPayouts')} /> : (
          <div className="overflow-x-auto"><table className="w-full min-w-[560px] text-sm">
            <thead className="border-y border-gray-100 bg-brand-50/60"><tr><th className="th">{t('inv.date')}</th><th className="th text-right">{t('inv.profitAmount')}</th><th className="th text-right">{t('inv.toMember')}</th><th className="th text-right">{t('inv.toBridge')}</th><th className="th text-right">{t('bonus.colCompany')}</th></tr></thead>
            <tbody className="divide-y divide-gray-100">{list.data.items.map((p) => (
              <tr key={p._id}><td className="td">{fmtDate(p.paidAt, lang)}<p className="text-[11px] text-gray-400">{p.note}</p></td><td className="td text-right font-semibold">{fmtMoney(p.amount, lang)}</td>
                <td className="td text-right">{fmtMoney(p.memberAmount, lang)}<p className="text-[11px] text-gray-400">{p.broughtBy?.fullName}</p></td>
                <td className="td text-right">{p.bridgeId ? <>{fmtMoney(p.bridgeAmount, lang)}<p className="text-[11px] text-gray-400">{p.bridgeId.fullName}</p></> : '—'}</td><td className="td text-right">{fmtMoney(p.companyAmount, lang)}</td></tr>
            ))}</tbody>
          </table></div>
        )}
      </div>)}
    </Modal>
  );
}

export default function Investors() {
  const { t, lang } = useLang();
  const toast = useToast();
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const dq = useDebounce(q);
  const { data, loading, error, reload } = useFetch('/admin/investors', { q: dq || undefined, status: status || undefined, page, limit: 15 });
  const [editing, setEditing] = useState(null);
  const [paying, setPaying] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);
  const setSt = async (i, s) => { try { await api.put(`/admin/investors/${i._id}`, { status: s }); toast.success(t('common.saved')); reload(); } catch (e) { toast.error(errMsg(e, t('common.errorGeneric'))); } };
  const del = async () => {
    setBusy(true);
    try { await api.delete(`/admin/investors/${deleting._id}`); toast.success(t('common.deleted')); setDeleting(null); reload(); }
    catch (e) { toast.error(errMsg(e, t('common.errorGeneric'))); setDeleting(null); } finally { setBusy(false); }
  };
  return (
    <div className="space-y-4">
      <p className="rounded-xl bg-brand-50 px-4 py-3 text-sm text-brand-800">{t('inv.adminHint')}</p>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1"><Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" /><input value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder={t('common.search')} className="input pl-10" aria-label={t('common.search')} /></div>
        <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="input sm:w-44" aria-label={t('common.status')}><option value="">{t('common.status')}</option><option value="pending">{t('inv.st_pending')}</option><option value="active">{t('inv.st_active')}</option><option value="closed">{t('inv.st_closed')}</option></select>
        <button className="btn btn-primary" onClick={() => setEditing({})}><Plus className="h-4 w-4" />{t('inv.add')}</button>
      </div>
      {data && <p className="text-sm text-gray-600">{t('inv.activeTotal')}: <b className="text-brand-900">{fmtMoney(data.activeAmount, lang)}</b></p>}
      <div className="card overflow-hidden">
        {loading && !data ? <PageLoader /> : error ? <ErrorState onRetry={reload} /> : !data.items.length ? <EmptyState icon={Banknote} title={t('inv.empty')} /> : (<>
          <div className="overflow-x-auto"><table className="w-full min-w-[760px] text-sm">
            <thead className="border-b border-gray-100 bg-brand-50/60"><tr><th className="th">{t('inv.investor')}</th><th className="th">{t('inv.broughtBy')}</th><th className="th text-right">{t('inv.amount')}</th><th className="th text-right">{t('inv.profit')}</th><th className="th">{t('common.status')}</th><th className="th text-right">{t('common.actions')}</th></tr></thead>
            <tbody className="divide-y divide-gray-100">{data.items.map((i) => (
              <tr key={i._id}>
                <td className="td"><p className="font-medium text-gray-900">{i.fullName}</p><p className="text-xs text-gray-500">{i.phone} · {fmtDate(i.investedAt, lang)}</p></td>
                <td className="td"><p className="text-gray-900">{i.broughtBy?.fullName}</p><p className="text-xs text-gray-500">{i.broughtBy?.bridgeId ? `${t('inv.bridge')}: ${i.broughtBy.bridgeId.fullName}` : t('inv.noBridge')}</p></td>
                <td className="td text-right">{fmtMoney(i.amount, lang)}</td><td className="td text-right">{fmtMoney(i.profit, lang)}</td>
                <td className="td"><Badge color={COLOR[i.status]}>{t(`inv.st_${i.status}`)}</Badge></td>
                <td className="td"><div className="flex justify-end gap-1">
                  {i.status === 'pending' && <button onClick={() => setSt(i, 'active')} title={t('inv.confirm')} aria-label={t('inv.confirm')} className="rounded-lg p-2 text-green-700 hover:bg-green-50"><CheckCircle2 className="h-4 w-4" /></button>}
                  {i.status === 'active' && <button onClick={() => setSt(i, 'closed')} title={t('inv.close')} aria-label={t('inv.close')} className="rounded-lg p-2 text-gray-600 hover:bg-gray-100"><Lock className="h-4 w-4" /></button>}
                  <button onClick={() => setPaying(i)} title={t('inv.profitTitle')} aria-label={t('inv.profitTitle')} className="rounded-lg p-2 text-brand-700 hover:bg-brand-50"><Coins className="h-4 w-4" /></button>
                  <button onClick={() => setEditing(i)} aria-label={t('common.edit')} className="rounded-lg p-2 text-gray-500 hover:bg-brand-50"><Pencil className="h-4 w-4" /></button>
                  <button onClick={() => setDeleting(i)} aria-label={t('common.delete')} className="rounded-lg p-2 text-red-500 hover:bg-red-50"><Trash2 className="h-4 w-4" /></button>
                </div></td>
              </tr>
            ))}</tbody>
          </table></div>
          <Pagination page={data.page} pages={data.pages} total={data.total} onPage={setPage} />
        </>)}
      </div>
      <InvestorForm investor={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); reload(); }} />
      <Payouts investor={paying} onClose={() => setPaying(null)} onChanged={reload} />
      <ConfirmDialog open={!!deleting} onClose={() => setDeleting(null)} onConfirm={del} busy={busy} message={<b>{deleting?.fullName}</b>} />
    </div>
  );
}
