import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Eye, Pencil, Plus, Power, Search, Trash2, UserCog } from 'lucide-react';
import { useLang } from '../../context/LangContext';
import { useToast } from '../../context/ToastContext';
import { useDebounce, useFetch } from '../../hooks/useApi';
import api, { errMsg, toFormData } from '../../services/api';
import { Avatar, Badge, ConfirmDialog, EmptyState, ErrorState, Field, ImageUpload, Modal, PageLoader, Spinner, StatusBadge } from '../../components/ui';
import { applyServerErrors, EMAIL_RE, fmtDate, PHONE_RE, toInputDate } from '../../utils/format';

export default function Members() {
  const { t, lang } = useLang();
  const toast = useToast();
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const dq = useDebounce(q);
  const { data, loading, error, reload } = useFetch('/admin/members', { q: dq || undefined, status: status || undefined });
  const [editing, setEditing] = useState(null); // {} for new
  const [viewing, setViewing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);

  const toggle = async (m) => {
    try { await api.put(`/admin/members/${m._id}`, { status: m.status === 'active' ? 'inactive' : 'active' }); toast.success(t('common.saved')); reload(); }
    catch (e) { toast.error(errMsg(e, t('common.errorGeneric'))); }
  };
  const del = async () => {
    setBusy(true);
    try { await api.delete(`/admin/members/${deleting._id}`); toast.success(t('admin.memberDeleted')); setDeleting(null); reload(); }
    catch (e) { toast.error(errMsg(e, t('common.errorGeneric'))); } finally { setBusy(false); }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1"><Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('admin.searchMembers')} className="input pl-10" aria-label={t('common.search')} /></div>
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="input sm:w-44" aria-label={t('common.status')}>
          <option value="">{t('admin.allStatus')}</option><option value="active">{t('common.active')}</option><option value="inactive">{t('common.inactive')}</option>
        </select>
        <button className="btn btn-primary" onClick={() => setEditing({})}><Plus className="h-4 w-4" />{t('admin.addMember')}</button>
      </div>

      <div className="card overflow-hidden">
        {loading && !data ? <PageLoader /> : error ? <ErrorState onRetry={reload} /> : !data.items.length ? <EmptyState icon={UserCog} /> : (
          <div className="overflow-x-auto">
            <table className="block w-full sm:table sm:min-w-[640px]">
              <thead className="hidden border-b border-gray-100 bg-brand-50/60 sm:table-header-group"><tr>
                <th className="th">{t('common.name')}</th><th className="th hidden sm:table-cell">{t('admin.designation')}</th><th className="th hidden md:table-cell">{t('admin.joiningDate')}</th>
                <th className="th hidden sm:table-cell">{t('admin.customersCount')}</th><th className="th hidden sm:table-cell">{t('common.status')}</th><th className="th text-right">{t('common.actions')}</th></tr></thead>
              <tbody className="block divide-y divide-gray-100 sm:table-row-group">
                {data.items.map((m) => (
                  <tr key={m._id} className="block hover:bg-brand-50/40 sm:table-row">
                    <td className="td block sm:table-cell"><div className="flex items-center gap-3"><Avatar src={m.photo} name={m.fullName} /><div className="min-w-0"><p className="font-medium text-gray-900">{m.fullName}</p><p className="truncate text-xs text-gray-500">{m.email || m.phone || '—'}</p><div className="mt-1 flex items-center gap-1 sm:hidden"><StatusBadge status={m.status} /><span className="text-xs text-gray-500">{lang === 'ne' && m.designationNe ? m.designationNe : m.designation}</span></div></div></div></td>
                    <td className="td hidden text-gray-700 sm:table-cell">{lang === 'ne' && m.designationNe ? m.designationNe : m.designation}{!m.isPublic && <Badge color="amber">hidden</Badge>}</td>
                    <td className="td hidden text-gray-600 md:table-cell">{fmtDate(m.joiningDate, lang)}</td>
                    <td className="td hidden sm:table-cell">{m.customerCount}</td>
                    <td className="td hidden sm:table-cell"><StatusBadge status={m.status} /></td>
                    <td className="td block !pt-0 sm:table-cell sm:!pt-3"><div className="flex justify-end gap-2 sm:gap-1">
                      <button className="btn btn-ghost btn-sm !min-h-10 !min-w-10 !px-2 max-sm:bg-brand-50" title={t('common.view')} aria-label={t('common.view')} onClick={() => setViewing(m)}><Eye className="h-4 w-4" /></button>
                      <button className="btn btn-ghost btn-sm !min-h-10 !min-w-10 !px-2 max-sm:bg-brand-50" title={t('common.edit')} aria-label={t('common.edit')} onClick={() => setEditing(m)}><Pencil className="h-4 w-4" /></button>
                      <button className="btn btn-ghost btn-sm !min-h-10 !min-w-10 !px-2 max-sm:bg-brand-50" title={t('admin.toggleStatus')} aria-label={t('admin.toggleStatus')} onClick={() => toggle(m)}><Power className="h-4 w-4" /></button>
                      <button className="btn btn-ghost btn-sm !min-h-10 !min-w-10 !px-2 max-sm:bg-brand-50 text-red-600" title={t('common.delete')} aria-label={t('common.delete')} onClick={() => setDeleting(m)}><Trash2 className="h-4 w-4" /></button>
                    </div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <MemberForm key={editing?._id || (editing ? 'new' : 'none')} member={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); reload(); }} />
      <MemberView member={viewing} onClose={() => setViewing(null)} />
      <ConfirmDialog open={!!deleting} onClose={() => setDeleting(null)} onConfirm={del} busy={busy} message={<><b>{deleting?.fullName}</b> — {t('admin.deleteMemberMsg')}</>} />
    </div>
  );
}

function MemberForm({ member, onClose, onSaved }) {
  const { t } = useLang();
  const toast = useToast();
  const [photo, setPhoto] = useState(undefined);
  const isNew = member && !member._id;
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm({
    values: member ? {
      fullName: member.fullName || '', email: member.email || '', phone: member.phone || '', designation: member.designation || '', designationNe: member.designationNe || '',
      bio: member.bio || '', bioNe: member.bioNe || '', joiningDate: toInputDate(member.joiningDate || new Date()), status: member.status || 'active',
      isPublic: member.isPublic ?? true, showContact: member.showContact ?? false, order: member.order ?? 0,
    } : undefined,
  });
  const submit = async (v) => {
    const payload = { ...v, photo: photo || undefined, removePhoto: photo === null ? 'true' : undefined };
    try {
      if (isNew) await api.post('/admin/members', toFormData(payload)); else await api.put(`/admin/members/${member._id}`, toFormData(payload));
      toast.success(t('common.saved')); setPhoto(undefined); onSaved();
    } catch (e) { if (!applyServerErrors(e, setError, t)) toast.error(errMsg(e, t('common.errorGeneric'))); }
  };
  const E = (k) => errors[k]?.message;
  return (
    <Modal open={!!member} wide onClose={onClose} title={isNew ? t('admin.addMember') : t('admin.editMember')}
      footer={<><button className="btn btn-outline" onClick={onClose}>{t('common.cancel')}</button><button form="member-form" className="btn btn-primary" disabled={isSubmitting}>{isSubmitting && <Spinner className="h-4 w-4" />}{isSubmitting ? t('common.saving') : t('common.save')}</button></>}>
      {member && (
        <form id="member-form" onSubmit={handleSubmit(submit)} noValidate className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2"><ImageUpload value={member.photo} onChange={setPhoto} label={t('common.photo')} rounded="rounded-full" /></div>
          <Field label={t('common.fullName')} error={E('fullName')} className="sm:col-span-2"><input className={`input ${E('fullName') ? 'input-error' : ''}`} {...register('fullName', { required: t('validation.required') })} /></Field>
          <Field label={t('common.email')} error={E('email')} optional><input type="email" className={`input ${E('email') ? 'input-error' : ''}`} {...register('email', { validate: (v) => !v || EMAIL_RE.test(v) || t('validation.email') })} /></Field>
          <Field label={t('common.phone')} error={E('phone')} optional><input type="tel" className={`input ${E('phone') ? 'input-error' : ''}`} {...register('phone', { validate: (v) => !v || PHONE_RE.test(v) || t('validation.phone') })} /></Field>
          <Field label={t('admin.designation')} error={E('designation')}><input className={`input ${E('designation') ? 'input-error' : ''}`} {...register('designation', { required: t('validation.required') })} /></Field>
          <Field label={t('admin.designationNe')} optional><input className="input" lang="ne" {...register('designationNe')} /></Field>
          <Field label={t('admin.bio')} optional className="sm:col-span-1"><textarea rows={3} className="input" maxLength={600} {...register('bio')} /></Field>
          <Field label={t('admin.bioNe')} optional className="sm:col-span-1"><textarea rows={3} lang="ne" className="input" maxLength={600} {...register('bioNe')} /></Field>
          <Field label={t('admin.joiningDate')}><input type="date" className="input" {...register('joiningDate')} /></Field>
          <Field label={t('common.status')}><select className="input" {...register('status')}><option value="active">{t('common.active')}</option><option value="inactive">{t('common.inactive')}</option></select></Field>
          <Field label={t('admin.order')}><input type="number" className="input" {...register('order')} /></Field>
          <div className="flex flex-col justify-end gap-2 pb-1 text-sm">
            <label className="flex cursor-pointer items-center gap-2"><input type="checkbox" className="h-4 w-4 accent-brand-700" {...register('isPublic')} />{t('admin.isPublic')}</label>
            <label className="flex cursor-pointer items-center gap-2"><input type="checkbox" className="h-4 w-4 accent-brand-700" {...register('showContact')} />{t('admin.showContact')}</label>
          </div>
        </form>
      )}
    </Modal>
  );
}

function MemberView({ member, onClose }) {
  const { t, lang } = useLang();
  const { data, loading } = useFetch(member ? `/admin/members/${member._id}` : null);
  return (
    <Modal open={!!member} onClose={onClose} wide title={member?.fullName || ''} footer={<button className="btn btn-primary" onClick={onClose}>{t('common.close')}</button>}>
      {member && (
        <div className="space-y-5">
          <div className="flex items-center gap-4"><Avatar src={member.photo} name={member.fullName} size="h-16 w-16" text="text-xl" /><div><p className="font-semibold">{member.designation}</p><p className="text-sm text-gray-500">{member.email} {member.phone && `· ${member.phone}`}</p></div></div>
          {member.bio && <p className="text-sm text-gray-600">{member.bio}</p>}
          <div>
            <h3 className="mb-2 text-sm font-semibold text-brand-900">{t('admin.memberCustomers')}{data ? ` (${data.customers.length})` : ''}</h3>
            {loading ? <PageLoader /> : !data?.customers?.length ? <EmptyState icon={UserCog} /> : (
              <ul className="divide-y divide-gray-100 rounded-xl border border-gray-100">
                {data.customers.map((c) => (
                  <li key={c._id} className="flex items-center justify-between gap-3 px-4 py-3"><div className="min-w-0"><p className="truncate text-sm font-medium">{c.fullName}</p><p className="truncate text-xs text-gray-500">{c.email} · {c.phone}</p></div><span className="shrink-0 text-xs text-gray-400">{fmtDate(c.createdAt, lang)}</span></li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
}
