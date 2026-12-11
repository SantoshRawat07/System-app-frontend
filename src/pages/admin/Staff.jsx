import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { IdCard, Pencil, Plus, Power, Search, Trash2 } from 'lucide-react';
import { useLang } from '../../context/LangContext';
import { useToast } from '../../context/ToastContext';
import { useDebounce, useFetch } from '../../hooks/useApi';
import api, { errMsg } from '../../services/api';
import { Avatar, ConfirmDialog, EmptyState, ErrorState, Field, Modal, PageLoader, PasswordInput, Spinner, StatusBadge } from '../../components/ui';
import { applyServerErrors, EMAIL_RE, fmtDateTime, fmtMoney, PHONE_RE } from '../../utils/format';

export default function Staff() {
  const { t, lang } = useLang();
  const toast = useToast();
  const [q, setQ] = useState('');
  const dq = useDebounce(q);
  const { data, loading, error, reload } = useFetch('/admin/staff', { q: dq || undefined });
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);

  const toggle = async (s) => {
    try { await api.put(`/admin/staff/${s._id}`, { status: s.status === 'active' ? 'inactive' : 'active' }); toast.success(t('common.saved')); reload(); }
    catch (e) { toast.error(errMsg(e, t('common.errorGeneric'))); }
  };
  const del = async () => {
    setBusy(true);
    try { await api.delete(`/admin/staff/${deleting._id}`); toast.success(t('common.deleted')); setDeleting(null); reload(); }
    catch (e) { toast.error(errMsg(e, t('common.errorGeneric'))); } finally { setBusy(false); }
  };

  return (
    <div className="space-y-4">
      <p className="rounded-xl bg-brand-50 px-4 py-3 text-sm text-brand-800">{t('admin.staffLoginHint')}</p>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1"><Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder={`${t('common.fullName')}, ${t('common.email')}`} className="input pl-10" aria-label={t('common.search')} /></div>
        <button className="btn btn-primary" onClick={() => setEditing({})}><Plus className="h-4 w-4" />{t('admin.addStaff')}</button>
      </div>

      <div className="card overflow-hidden">
        {loading && !data ? <PageLoader /> : error ? <ErrorState onRetry={reload} /> : !data.items.length ? <EmptyState icon={IdCard} /> : (
          <ul className="divide-y divide-gray-100">
            {data.items.map((s) => (
              <li key={s._id} className="flex flex-wrap items-center gap-3 p-4">
                <Avatar name={s.fullName} />
                <div className="min-w-0 flex-1 basis-48">
                  <p className="font-medium text-gray-900">{s.fullName}</p>
                  <p className="truncate text-xs text-gray-500">{s.email}{s.phone ? ` · ${s.phone}` : ''}</p>
                  <p className="mt-0.5 text-xs text-gray-500">{t('admin.purchasesRecorded')}: <b className="text-gray-800">{s.purchaseCount}</b> · {fmtMoney(s.purchaseTotal, lang)} · {t('admin.lastLoginAt')}: {fmtDateTime(s.lastLoginAt, lang)}</p>
                </div>
                <StatusBadge status={s.status} />
                <div className="flex gap-1">
                  <button className="btn btn-ghost btn-sm !min-h-10 !min-w-10 !px-2" title={t('common.edit')} aria-label={t('common.edit')} onClick={() => setEditing(s)}><Pencil className="h-4 w-4" /></button>
                  <button className="btn btn-ghost btn-sm !min-h-10 !min-w-10 !px-2" title={t('admin.toggleStatus')} aria-label={t('admin.toggleStatus')} onClick={() => toggle(s)}><Power className="h-4 w-4" /></button>
                  <button className="btn btn-ghost btn-sm !min-h-10 !min-w-10 !px-2 text-red-600" title={t('common.delete')} aria-label={t('common.delete')} onClick={() => setDeleting(s)}><Trash2 className="h-4 w-4" /></button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <StaffForm key={editing?._id || (editing ? 'new' : 'none')} staff={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); reload(); }} />
      <ConfirmDialog open={!!deleting} onClose={() => setDeleting(null)} onConfirm={del} busy={busy} message={<><b>{deleting?.fullName}</b> — {t('admin.deleteStaffMsg')}</>} />
    </div>
  );
}

function StaffForm({ staff, onClose, onSaved }) {
  const { t } = useLang();
  const toast = useToast();
  const isNew = staff && !staff._id;
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm({
    values: staff ? { fullName: staff.fullName || '', email: staff.email || '', phone: staff.phone || '', password: '', status: staff.status || 'active' } : undefined,
  });
  const E = (k) => errors[k]?.message;
  const submit = async (v) => {
    try {
      if (isNew) await api.post('/admin/staff', { fullName: v.fullName, email: v.email, phone: v.phone, password: v.password });
      else await api.put(`/admin/staff/${staff._id}`, { fullName: v.fullName, email: v.email, phone: v.phone, status: v.status, password: v.password || undefined });
      toast.success(t('common.saved')); onSaved();
    } catch (e) { if (!applyServerErrors(e, setError, t)) toast.error(errMsg(e, t('common.errorGeneric'))); }
  };
  const passRules = { minLength: { value: 8, message: t('validation.passMin') }, validate: (v) => !v || (/[A-Za-z]/.test(v) && /[0-9]/.test(v)) || t('validation.passLetterNumber') };
  return (
    <Modal open={!!staff} onClose={onClose} title={isNew ? t('admin.addStaff') : t('admin.editStaff')}
      footer={<><button className="btn btn-outline" onClick={onClose}>{t('common.cancel')}</button><button form="staff-form" className="btn btn-primary" disabled={isSubmitting}>{isSubmitting && <Spinner className="h-4 w-4" />}{isSubmitting ? t('common.saving') : t('common.save')}</button></>}>
      {staff && (
        <form id="staff-form" onSubmit={handleSubmit(submit)} noValidate className="space-y-4">
          <Field label={t('common.fullName')} optional error={E('fullName')}><input className={`input ${E('fullName') ? 'input-error' : ''}`} {...register('fullName')} /></Field>
          <Field label={t('common.email')} error={E('email')}><input type="email" autoComplete="off" className={`input ${E('email') ? 'input-error' : ''}`} {...register('email', { required: t('validation.required'), pattern: { value: EMAIL_RE, message: t('validation.email') } })} /></Field>
          <Field label={t('common.phone')} optional error={E('phone')}><input type="tel" className={`input ${E('phone') ? 'input-error' : ''}`} {...register('phone', { validate: (v) => !v || PHONE_RE.test(v) || t('validation.phone') })} /></Field>
          <Field label={isNew ? t('common.password') : t('admin.newPassword')} error={E('password')} hint={isNew ? undefined : t('admin.keepPassword')}>
            <PasswordInput autoComplete="new-password" invalid={!!E('password')} {...register('password', isNew ? { required: t('validation.required'), ...passRules } : passRules)} />
          </Field>
          {!isNew && <Field label={t('common.status')}><select className="input" {...register('status')}><option value="active">{t('common.active')}</option><option value="inactive">{t('common.inactive')}</option></select></Field>}
        </form>
      )}
    </Modal>
  );
}
