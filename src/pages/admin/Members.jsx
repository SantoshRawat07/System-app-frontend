import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { AlertTriangle, CheckCircle2, Eye, PieChart, Pencil, Plus, Power, Search, Trash2, UserCog } from 'lucide-react';
import { useLang } from '../../context/LangContext';
import { useToast } from '../../context/ToastContext';
import { useDebounce, useFetch } from '../../hooks/useApi';
import api, { errMsg, toFormData } from '../../services/api';
import { Avatar, Badge, ConfirmDialog, EmptyState, ErrorState, Field, ImageUpload, Modal, PageLoader, PasswordInput, Spinner, StatusBadge } from '../../components/ui';
import { applyServerErrors, EMAIL_RE, fmtDate, fmtMoney, PHONE_RE, toInputDate } from '../../utils/format';

const fmt = (n) => Number(n || 0).toLocaleString('en-IN');

function ShareholdingCard({ sh, onChanged }) {
  const { t } = useLang();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [total, setTotal] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const pct = Math.min(sh.percentAllocated, 100);
  const state = sh.over ? 'over' : sh.remaining > 0 ? 'under' : 'ok';
  const tone = { over: 'border-red-300 bg-red-50 text-red-800', under: 'border-amber-300 bg-amber-50 text-amber-900', ok: 'border-brand-200 bg-brand-50 text-brand-800' }[state];
  const save = async () => {
    const n = Number(total);
    if (!Number.isInteger(n) || n < 1) { setErr(t('validation.required')); return; }
    setBusy(true); setErr('');
    try { await api.put('/admin/shareholding', { totalShares: n }); toast.success(t('common.saved')); setOpen(false); onChanged(); }
    catch (e) { setErr(e.response?.data?.details?.totalShares || errMsg(e, t('common.errorGeneric'))); } finally { setBusy(false); }
  };
  return (
    <section className="card p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 font-semibold text-brand-900"><PieChart className="h-5 w-5 text-brand-600" />{t('admin.shareholding')} <span className="font-mono text-xs font-medium text-gray-500">ABRP</span></h2>
        <button className="btn btn-outline btn-sm" onClick={() => { setTotal(String(sh.totalShares)); setErr(''); setOpen(true); }}>{t('admin.changeTotal')}</button>
      </div>
      <dl className="mt-3 grid grid-cols-3 gap-2 text-center sm:gap-4">
        {[[t('admin.totalShares'), fmt(sh.totalShares)], [t('admin.allocated'), `${fmt(sh.allocated)} (${sh.percentAllocated}%)`], [t('admin.remaining'), fmt(sh.remaining)]].map(([k, v]) => (
          <div key={k} className="rounded-xl bg-brand-50/60 p-2.5"><dt className="text-[11px] leading-tight text-gray-500 sm:text-xs">{k}</dt><dd className={`mt-1 text-sm font-bold sm:text-lg ${k === t('admin.remaining') && sh.remaining < 0 ? 'text-red-600' : 'text-brand-900'}`}>{v}</dd></div>
        ))}
      </dl>
      <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-gray-100" role="progressbar" aria-valuenow={sh.percentAllocated} aria-valuemin={0} aria-valuemax={100}>
        <div className={`h-full rounded-full ${sh.over ? 'bg-red-500' : 'bg-brand-600'}`} style={{ width: `${pct}%` }} />
      </div>
      <p className={`mt-3 flex items-start gap-2 rounded-xl border px-3 py-2 text-sm ${tone}`} role={sh.over ? 'alert' : undefined}>
        {state === 'ok' ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> : <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />}
        <span>{state === 'over' ? `${t('admin.shareOver')} (${fmt(sh.allocated)} / ${fmt(sh.totalShares)} = ${sh.percentAllocated}%)` : state === 'under' ? t('admin.shareUnder') : t('admin.shareOk')}</span>
      </p>
      <Modal open={open} onClose={() => setOpen(false)} title={t('admin.totalShares')}
        footer={<><button className="btn btn-outline" onClick={() => setOpen(false)}>{t('common.cancel')}</button><button className="btn btn-primary" onClick={save} disabled={busy}>{busy && <Spinner className="h-4 w-4" />}{t('common.save')}</button></>}>
        <Field label={t('admin.totalShares')} error={err}><input type="number" min="1" step="1" inputMode="numeric" className={`input ${err ? 'input-error' : ''}`} value={total} onChange={(e) => setTotal(e.target.value)} /></Field>
      </Modal>
    </section>
  );
}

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

      {data?.shareholding && <ShareholdingCard sh={data.shareholding} onChanged={reload} />}

      <div className="card overflow-hidden">
        {loading && !data ? <PageLoader /> : error ? <ErrorState onRetry={reload} /> : !data.items.length ? <EmptyState icon={UserCog} /> : (
          <div className="overflow-x-auto">
            <table className="block w-full sm:table sm:min-w-[640px]">
              <thead className="hidden border-b border-gray-100 bg-brand-50/60 sm:table-header-group"><tr>
                <th className="th">{t('common.name')}</th><th className="th hidden sm:table-cell">{t('admin.designation')}</th><th className="th hidden sm:table-cell">{t('admin.shareKitta')}</th><th className="th hidden md:table-cell">{t('admin.joiningDate')}</th>
                <th className="th hidden sm:table-cell">{t('admin.customersCount')}</th><th className="th hidden sm:table-cell">{t('common.status')}</th><th className="th text-right">{t('common.actions')}</th></tr></thead>
              <tbody className="block divide-y divide-gray-100 sm:table-row-group">
                {data.items.map((m) => (
                  <tr key={m._id} className="block hover:bg-brand-50/40 sm:table-row">
                    <td className="td block sm:table-cell"><div className="flex items-center gap-3"><Avatar src={m.photo} name={m.fullName} /><div className="min-w-0"><p className="font-medium text-gray-900">{m.fullName}</p><p className="font-mono text-xs font-semibold text-brand-700">{m.memberCode || '—'}</p><p className="truncate text-xs text-gray-500">{m.email || m.phone || '—'}</p><p className="text-xs font-medium text-gray-700 sm:hidden">{fmt(m.shareKitta)} {t('admin.shareKitta').toLowerCase()} · {m.percent}%</p><div className="mt-1 flex items-center gap-1 sm:hidden"><StatusBadge status={m.status} /><span className="text-xs text-gray-500">{lang === 'ne' && m.designationNe ? m.designationNe : m.designation}</span></div></div></div></td>
                    <td className="td hidden text-gray-700 sm:table-cell">{lang === 'ne' && m.designationNe ? m.designationNe : m.designation}{!m.isPublic && <Badge color="amber">hidden</Badge>}</td>
                    <td className="td hidden whitespace-nowrap text-gray-800 sm:table-cell"><span className="font-semibold">{fmt(m.shareKitta)}</span> <span className="text-gray-500">({m.percent}%)</span></td>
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

      <MemberForm key={editing?._id || (editing ? 'new' : 'none')} member={editing} totalShares={data?.shareholding?.totalShares || 0} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); reload(); }} />
      <MemberView member={viewing} onClose={() => setViewing(null)} />
      <ConfirmDialog open={!!deleting} onClose={() => setDeleting(null)} onConfirm={del} busy={busy} message={<><b>{deleting?.fullName}</b> — {t('admin.deleteMemberMsg')}</>} />
    </div>
  );
}

function MemberForm({ member, totalShares, onClose, onSaved }) {
  const { t } = useLang();
  const toast = useToast();
  const [photo, setPhoto] = useState(undefined);
  const isNew = member && !member._id;
  const allMembers = useFetch('/admin/members', { limit: 200 });
  const { register, handleSubmit, setError, watch, formState: { errors, isSubmitting } } = useForm({
    values: member ? {
      shareKitta: member.shareKitta ?? 0,
      fullName: member.fullName || '', email: member.email || '', phone: member.phone || '', designation: member.designation || '', designationNe: member.designationNe || '',
      bio: member.bio || '', bioNe: member.bioNe || '', joiningDate: toInputDate(member.joiningDate || new Date()), status: member.status || 'active',
      password: '', bridgeId: member.bridgeId?._id || member.bridgeId || '', isPublic: member.isPublic ?? true, showContact: member.showContact ?? false, order: member.order ?? 0,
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
          {!isNew && <Field label={t('admin.memberCode')}><input readOnly className="input bg-gray-50 font-mono" value={member.memberCode || '—'} /></Field>}
          <Field label={t('admin.shareKitta')} error={E('shareKitta')} hint={totalShares ? `= ${Math.round((Number(watch('shareKitta')) || 0) / totalShares * 10000) / 100}% ${t('admin.ofTotal')} (${fmt(totalShares)})` : undefined}>
            <input type="number" min="0" step="1" inputMode="numeric" className={`input ${E('shareKitta') ? 'input-error' : ''}`}
              {...register('shareKitta', { required: t('validation.required'), validate: (v) => (Number.isInteger(Number(v)) && Number(v) >= 0) || t('validation.required') })} />
          </Field>
          <Field label={t('common.email')} error={E('email')} optional><input type="email" className={`input ${E('email') ? 'input-error' : ''}`} {...register('email', { validate: (v) => !v || EMAIL_RE.test(v) || t('validation.email') })} /></Field>
          <Field label={t('common.phone')} error={E('phone')} optional><input type="tel" className={`input ${E('phone') ? 'input-error' : ''}`} {...register('phone', { validate: (v) => !v || PHONE_RE.test(v) || t('validation.phone') })} /></Field>
          <Field label={t('mem.adminPw')} error={E('password')} optional hint={member.loginEnabled ? t('mem.adminPwSet') : t('mem.adminPwHint')} className="sm:col-span-2">
            <PasswordInput autoComplete="new-password" invalid={!!E('password')} {...register('password', { validate: (v) => !v || (v.length >= 8 && /[A-Za-z]/.test(v) && /[0-9]/.test(v)) || t('validation.passMin') })} />
          </Field>
          <Field label={t('inv.bridge')} error={E('bridgeId')} optional hint={t('inv.bridgeHint')} className="sm:col-span-2">
            <select className={`input ${E('bridgeId') ? 'input-error' : ''}`} {...register('bridgeId')}>
              <option value="">{t('inv.noBridge')}</option>{(allMembers.data?.items || []).filter((x) => x._id !== member._id).map((x) => <option key={x._id} value={x._id}>{x.fullName} ({x.memberCode})</option>)}
            </select>
          </Field>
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
          <div className="flex items-center gap-4"><Avatar src={member.photo} name={member.fullName} size="h-16 w-16" text="text-xl" /><div><p className="font-semibold">{member.designation}</p><p className="font-mono text-sm font-semibold text-brand-700">{member.memberCode || '—'}</p><p className="text-sm text-gray-700">{fmt(member.shareKitta)} {t('admin.shareKitta').toLowerCase()} · {data?.member?.percent ?? member.percent}%</p><p className="text-sm text-gray-500">{member.email} {member.phone && `· ${member.phone}`}</p></div></div>
          {member.bio && <p className="text-sm text-gray-600">{member.bio}</p>}
          {data?.commission && (data.commission.earnedTotal > 0 || data.commission.paid > 0 || data.commission.pending > 0) && (
            <div className="rounded-xl bg-brand-50/70 p-3 text-sm">
              <p className="text-xs text-gray-500">{t('bonus.memberEarned')}</p>
              <p className="mt-1 font-semibold text-brand-900">{fmtMoney(data.commission.earnedTotal, lang)} · {t('bonus.memberEarnedToday')}: {fmtMoney(data.commission.earnedToday, lang)}</p>
              <p className="mt-0.5 text-xs text-gray-500">{t('bonus.memberCustSpent')}: {fmtMoney(data.commission.customerSpent, lang)}</p>
              <div className="my-2 border-t border-brand-100" />
              <p className="text-xs text-gray-500">{t('bonus.commission')}</p>
              <p className="mt-1 font-semibold text-brand-900">{t('bonus.commissionPaid')}: {fmtMoney(data.commission.paid, lang)} · {t('bonus.commissionPending')}: {fmtMoney(data.commission.pending, lang)}</p>
            </div>
          )}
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
