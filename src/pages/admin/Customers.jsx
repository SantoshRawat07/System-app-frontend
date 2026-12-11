import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Eye, Pencil, Plus, Power, Search, Trash2, Users } from 'lucide-react';
import { useLang } from '../../context/LangContext';
import { useToast } from '../../context/ToastContext';
import { useDebounce, useFetch } from '../../hooks/useApi';
import api, { errMsg, toFormData } from '../../services/api';
import PurchaseList from '../../components/PurchaseList';
import { Avatar, Badge, ConfirmDialog, EmptyState, ErrorState, Field, Modal, PageLoader, PasswordInput, Pagination, SearchSelect, Spinner, StatusBadge } from '../../components/ui';
import { applyServerErrors, EMAIL_RE, fmtDate, fmtDateTime, fmtMoney, PHONE_RE } from '../../utils/format';

// Purchases and bonus of one customer, shown inside the customer details window.
function CustomerBonus({ id }) {
  const { t, lang } = useLang();
  const { data, loading } = useFetch(`/admin/customers/${id}/bonus`);
  if (loading) return <PageLoader />;
  if (!data) return null;
  const b = data.bonus;
  return (
    <div className="space-y-3 border-t border-gray-100 pt-4">
      <h3 className="text-sm font-semibold text-brand-900">{t('bonus.customerBonus')}</h3>
      <dl className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
        {[[t('bonus.spent'), b.totalSpent], [t('bonus.earned'), b.totalEarned], [t('bonus.available'), b.available], [t('bonus.withdrawn'), b.withdrawn]].map(([k, v]) => (
          <div key={k} className="rounded-xl bg-brand-50/60 p-3"><dt className="text-xs text-gray-500">{k}</dt><dd className="mt-0.5 font-bold text-brand-900">{fmtMoney(v, lang)}</dd></div>
        ))}
      </dl>
      {data.purchases.length > 0 && <PurchaseList items={data.purchases} scope="admin" showBonus showStaff />}
    </div>
  );
}

const TypeBadge = ({ c }) => {
  const { t } = useLang();
  return c.memberId ? <Badge color="blue">{t('admin.viaMember')}</Badge> : c.referredBy ? <Badge color="green">{t('admin.viaCustomer')} · {c.referredBy.customerNo}</Badge> : <Badge color="gray">{t('admin.independent')}</Badge>;
};

export default function Customers() {
  const { t, lang } = useLang();
  const toast = useToast();
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [type, setType] = useState('');
  const [memberId, setMemberId] = useState('');
  const [page, setPage] = useState(1);
  const dq = useDebounce(q);
  const params = { q: dq || undefined, status: status || undefined, registrationType: type || undefined, memberId: memberId || undefined, page, limit: 15 };
  const { data, loading, error, reload } = useFetch('/admin/customers', params);
  const members = useFetch('/admin/members', { limit: 200 });
  const memberOpts = useMemo(() => (members.data?.items || []).map((m) => ({ value: m._id, label: m.fullName, sub: m.designation, photo: m.photo })), [members.data]);
  const [editing, setEditing] = useState(null);
  const [viewing, setViewing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);
  const reset = (fn) => (e) => { fn(e.target.value); setPage(1); };

  const toggle = async (c) => {
    try { await api.put(`/admin/customers/${c._id}`, { status: c.status === 'active' ? 'inactive' : 'active' }); toast.success(t('common.saved')); reload(); }
    catch (e) { toast.error(errMsg(e, t('common.errorGeneric'))); }
  };
  const del = async () => {
    setBusy(true);
    try { await api.delete(`/admin/customers/${deleting._id}`); toast.success(t('common.deleted')); setDeleting(null); reload(); }
    catch (e) { toast.error(errMsg(e, t('common.errorGeneric'))); } finally { setBusy(false); }
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-[1fr_auto_auto_16rem_auto]">
        <div className="relative col-span-2 xl:col-span-1"><Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" /><input value={q} onChange={reset(setQ)} placeholder={`${t('admin.customerNo')}, ${t('common.fullName')}, ${t('common.email')}, ${t('common.phone')}`} className="input pl-10" aria-label={t('common.search')} /></div>
        <select value={status} onChange={reset(setStatus)} className="input" aria-label={t('common.status')}><option value="">{t('admin.allStatus')}</option><option value="active">{t('common.active')}</option><option value="inactive">{t('common.inactive')}</option></select>
        <select value={type} onChange={reset(setType)} className="input" aria-label={t('admin.regType')}><option value="">{t('admin.allTypes')}</option><option value="member">{t('admin.viaMember')}</option><option value="customer">{t('admin.viaCustomer')}</option><option value="independent">{t('admin.independent')}</option></select>
        <div className="col-span-2 xl:col-span-1"><SearchSelect options={memberOpts} value={memberId} onChange={(v) => { setMemberId(v); setPage(1); }} placeholder={`${t('common.member')}: ${t('common.all')}`} allowClear clearLabel={t('common.all')} searchPlaceholder={t('auth.searchMember')} /></div>
        <button className="btn btn-primary col-span-2 xl:col-span-1" onClick={() => setEditing({})}><Plus className="h-4 w-4" />{t('admin.addCustomer')}</button>
      </div>

      <div className="card overflow-hidden">
        {loading && !data ? <PageLoader /> : error ? <ErrorState onRetry={reload} /> : !data.items.length ? <EmptyState icon={Users} /> : (
          <>
            <div className="overflow-x-auto">
              <table className="block w-full sm:table sm:min-w-[720px]">
                <thead className="hidden border-b border-gray-100 bg-brand-50/60 sm:table-header-group"><tr>
                  <th className="th">{t('common.customer')}</th><th className="th hidden lg:table-cell">{t('common.phone')}</th><th className="th hidden sm:table-cell">{t('admin.regType')}</th><th className="th hidden md:table-cell">{t('common.member')}</th>
                  <th className="th hidden md:table-cell">{t('admin.registeredOn')}</th><th className="th hidden sm:table-cell">{t('common.status')}</th><th className="th text-right">{t('common.actions')}</th></tr></thead>
                <tbody className="block divide-y divide-gray-100 sm:table-row-group">
                  {data.items.map((c) => (
                    <tr key={c._id} className="block hover:bg-brand-50/40 sm:table-row">
                      <td className="td block sm:table-cell"><div className="flex items-center gap-3"><Avatar src={c.photo} name={c.fullName} /><div className="min-w-0"><p className="font-medium text-gray-900">{c.fullName}</p><p className="font-mono text-xs font-semibold text-brand-700">{c.customerNo}</p><p className="truncate text-xs text-gray-500">{c.email}</p><div className="mt-1 flex gap-1 sm:hidden"><StatusBadge status={c.status} /><TypeBadge c={c} /></div></div></div></td>
                      <td className="td hidden text-gray-600 lg:table-cell">{c.phone}</td>
                      <td className="td hidden sm:table-cell"><TypeBadge c={c} /></td>
                      <td className="td hidden text-gray-700 md:table-cell">{c.memberId?.fullName || (c.referredBy ? `${c.referredBy.fullName} (${c.referredBy.customerNo})` : '—')}</td>
                      <td className="td hidden text-gray-600 md:table-cell">{fmtDate(c.createdAt, lang)}</td>
                      <td className="td hidden sm:table-cell"><StatusBadge status={c.status} /></td>
                      <td className="td block !pt-0 sm:table-cell sm:!pt-3"><div className="flex justify-end gap-2 sm:gap-1">
                        <button className="btn btn-ghost btn-sm !min-h-10 !min-w-10 !px-2 max-sm:bg-brand-50" title={t('common.view')} aria-label={t('common.view')} onClick={() => setViewing(c)}><Eye className="h-4 w-4" /></button>
                        <button className="btn btn-ghost btn-sm !min-h-10 !min-w-10 !px-2 max-sm:bg-brand-50" title={t('common.edit')} aria-label={t('common.edit')} onClick={() => setEditing(c)}><Pencil className="h-4 w-4" /></button>
                        <button className="btn btn-ghost btn-sm !min-h-10 !min-w-10 !px-2 max-sm:bg-brand-50" title={t('admin.toggleStatus')} aria-label={t('admin.toggleStatus')} onClick={() => toggle(c)}><Power className="h-4 w-4" /></button>
                        <button className="btn btn-ghost btn-sm !min-h-10 !min-w-10 !px-2 max-sm:bg-brand-50 text-red-600" title={t('common.delete')} aria-label={t('common.delete')} onClick={() => setDeleting(c)}><Trash2 className="h-4 w-4" /></button>
                      </div></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination page={data.page} pages={data.pages} total={data.total} onPage={setPage} />
          </>
        )}
      </div>

      <CustomerForm key={editing?._id || (editing ? 'new' : 'none')} customer={editing} memberOpts={memberOpts} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); reload(); }} />
      <Modal open={!!viewing} wide onClose={() => setViewing(null)} title={t('admin.customerDetails')} footer={<button className="btn btn-primary" onClick={() => setViewing(null)}>{t('common.close')}</button>}>
        {viewing && (
          <div className="space-y-4">
            <div className="flex items-center gap-4"><Avatar src={viewing.photo} name={viewing.fullName} size="h-16 w-16" text="text-xl" /><div><p className="text-lg font-semibold">{viewing.fullName}</p><div className="mt-1 flex gap-2"><StatusBadge status={viewing.status} /><TypeBadge c={viewing} /></div></div></div>
            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              {[[t('admin.customerNo'), viewing.customerNo], ...(viewing.referredBy ? [[t('auth.referredBy'), `${viewing.referredBy.fullName} (${viewing.referredBy.customerNo})`]] : []), [t('common.email'), viewing.email], [t('common.phone'), viewing.phone], [t('common.address'), viewing.address], [t('admin.registeredOn'), fmtDateTime(viewing.createdAt, lang)],
                [t('dash.lastLogin'), fmtDateTime(viewing.lastLoginAt, lang)], [t('admin.assignMember'), viewing.memberId ? `${viewing.memberId.fullName} (${viewing.memberId.designation || ''})` : t('admin.noMemberOpt')]].map(([k, v]) => (
                <div key={k} className="rounded-xl bg-brand-50/60 p-3"><dt className="text-xs text-gray-500">{k}</dt><dd className="mt-0.5 break-words font-medium text-gray-800">{v || '—'}</dd></div>
              ))}
            </dl>
            <CustomerBonus id={viewing._id} />
          </div>
        )}
      </Modal>
      <ConfirmDialog open={!!deleting} onClose={() => setDeleting(null)} onConfirm={del} busy={busy} message={<><b>{deleting?.fullName}</b> — {t('admin.deleteCustomerMsg')}</>} />
    </div>
  );
}

function CustomerForm({ customer, memberOpts, onClose, onSaved }) {
  const { t } = useLang();
  const toast = useToast();
  const isNew = customer && !customer._id;
  const [memberId, setMemberId] = useState(customer?.memberId?._id || '');
  const { register, handleSubmit, watch, setError, formState: { errors, isSubmitting } } = useForm({
    values: customer ? { fullName: customer.fullName || '', email: customer.email || '', phone: customer.phone || '', address: customer.address || '', status: customer.status || 'active', password: '', confirmPassword: '' } : undefined,
  });
  const E = (k) => errors[k]?.message;
  const submit = async (v) => {
    try {
      if (isNew) await api.post('/admin/customers', toFormData({ ...v, memberId }));
      else { const { password, confirmPassword, ...rest } = v; await api.put(`/admin/customers/${customer._id}`, { ...rest, memberId: memberId || null }); }
      toast.success(t('common.saved')); onSaved();
    } catch (e) { if (!applyServerErrors(e, setError, t)) toast.error(errMsg(e, t('common.errorGeneric'))); }
  };
  return (
    <Modal open={!!customer} wide onClose={onClose} title={isNew ? t('admin.addCustomer') : t('admin.editCustomer')}
      footer={<><button className="btn btn-outline" onClick={onClose}>{t('common.cancel')}</button><button form="customer-form" className="btn btn-primary" disabled={isSubmitting}>{isSubmitting && <Spinner className="h-4 w-4" />}{isSubmitting ? t('common.saving') : t('common.save')}</button></>}>
      {customer && (
        <form id="customer-form" onSubmit={handleSubmit(submit)} noValidate className="grid gap-4 sm:grid-cols-2">
          <Field label={t('common.fullName')} error={E('fullName')} className="sm:col-span-2"><input className={`input ${E('fullName') ? 'input-error' : ''}`} {...register('fullName', { required: t('validation.required') })} /></Field>
          <Field label={t('common.email')} error={E('email')}><input type="email" className={`input ${E('email') ? 'input-error' : ''}`} {...register('email', { required: t('validation.required'), pattern: { value: EMAIL_RE, message: t('validation.email') } })} /></Field>
          <Field label={t('common.phone')} error={E('phone')}><input type="tel" className={`input ${E('phone') ? 'input-error' : ''}`} {...register('phone', { required: t('validation.required'), pattern: { value: PHONE_RE, message: t('validation.phone') } })} /></Field>
          <Field label={t('common.address')} error={E('address')} className="sm:col-span-2"><input className={`input ${E('address') ? 'input-error' : ''}`} {...register('address', { required: t('validation.required') })} /></Field>
          <Field label={t('admin.assignMember')} className="sm:col-span-1"><SearchSelect options={memberOpts} value={memberId} onChange={setMemberId} placeholder={t('admin.noMemberOpt')} allowClear clearLabel={t('admin.noMemberOpt')} /></Field>
          <Field label={t('common.status')}><select className="input" {...register('status')}><option value="active">{t('common.active')}</option><option value="inactive">{t('common.inactive')}</option></select></Field>
          {isNew && (<>
            <Field label={t('common.password')} error={E('password')}><PasswordInput autoComplete="new-password" invalid={!!E('password')} {...register('password', { required: t('validation.required'), minLength: { value: 8, message: t('validation.passMin') }, validate: (v) => (/[A-Za-z]/.test(v) && /\d/.test(v)) || t('validation.passLetterNumber') })} /></Field>
            <Field label={t('common.confirmPassword')} error={E('confirmPassword')}><PasswordInput autoComplete="new-password" invalid={!!E('confirmPassword')} {...register('confirmPassword', { required: t('validation.required'), validate: (v) => v === watch('password') || t('validation.passMatch') })} /></Field>
          </>)}
        </form>
      )}
    </Modal>
  );
}
