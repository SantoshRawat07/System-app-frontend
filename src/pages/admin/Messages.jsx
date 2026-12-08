import { useState } from 'react';
import { CheckCheck, Inbox, Mail, MailOpen, Phone, Trash2 } from 'lucide-react';
import { useLang } from '../../context/LangContext';
import { useToast } from '../../context/ToastContext';
import { useFetch } from '../../hooks/useApi';
import api, { errMsg } from '../../services/api';
import { Badge, ConfirmDialog, EmptyState, ErrorState, Modal, PageLoader } from '../../components/ui';
import { fmtDateTime } from '../../utils/format';

const COLOR = { new: 'amber', read: 'blue', responded: 'green' };

export default function Messages() {
  const { t, lang } = useLang();
  const toast = useToast();
  const [status, setStatus] = useState('');
  const { data, loading, error, reload } = useFetch('/admin/messages', { status: status || undefined });
  const [open, setOpen] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);
  const label = (s) => t(`admin.status${s[0].toUpperCase()}${s.slice(1)}`);

  const setSt = async (m, st) => {
    try { const { data: r } = await api.patch(`/admin/messages/${m._id}`, { status: st }); setOpen((o) => (o && o._id === m._id ? r.message : o)); reload(); }
    catch (e) { toast.error(errMsg(e, t('common.errorGeneric'))); }
  };
  const view = (m) => { setOpen(m); if (m.status === 'new') setSt(m, 'read'); };
  const del = async () => {
    setBusy(true);
    try { await api.delete(`/admin/messages/${deleting._id}`); toast.success(t('common.deleted')); setDeleting(null); setOpen(null); reload(); }
    catch (e) { toast.error(errMsg(e, t('common.errorGeneric'))); } finally { setBusy(false); }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {['', 'new', 'read', 'responded'].map((s) => (
          <button key={s} onClick={() => setStatus(s)} className={`btn btn-sm ${status === s ? 'btn-primary' : 'btn-outline'}`}>{s ? label(s) : t('common.all')}</button>
        ))}
      </div>
      <div className="card overflow-hidden">
        {loading && !data ? <PageLoader /> : error ? <ErrorState onRetry={reload} /> : !data.items.length ? <EmptyState icon={Inbox} title={t('admin.noMessages')} /> : (
          <ul className="divide-y divide-gray-100">
            {data.items.map((m) => (
              <li key={m._id}>
                <button onClick={() => view(m)} className={`flex w-full items-start gap-3 px-4 py-4 text-left hover:bg-brand-50/50 ${m.status === 'new' ? 'bg-amber-50/40' : ''}`}>
                  <span className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${m.status === 'new' ? 'bg-amber-100 text-amber-700' : 'bg-brand-100 text-brand-700'}`}>{m.status === 'new' ? <Mail className="h-4 w-4" /> : <MailOpen className="h-4 w-4" />}</span>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-2"><span className={`truncate ${m.status === 'new' ? 'font-semibold' : 'font-medium'} text-gray-900`}>{m.subject}</span><Badge color={COLOR[m.status]}>{label(m.status)}</Badge></span>
                    <span className="mt-0.5 block truncate text-sm text-gray-500">{m.fullName} · {m.email}</span>
                    <span className="mt-1 line-clamp-1 block text-sm text-gray-600">{m.message}</span>
                  </span>
                  <span className="hidden shrink-0 text-xs text-gray-400 sm:block">{fmtDateTime(m.createdAt, lang)}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <Modal open={!!open} onClose={() => setOpen(null)} wide title={open?.subject || ''}
        footer={open && <>
          <button className="btn btn-outline text-red-600" onClick={() => setDeleting(open)}><Trash2 className="h-4 w-4" />{t('common.delete')}</button>
          {open.status !== 'read' && <button className="btn btn-outline" onClick={() => setSt(open, 'read')}><MailOpen className="h-4 w-4" />{open.status === 'responded' ? t('admin.markRead') : t('admin.markRead')}</button>}
          {open.status !== 'new' && <button className="btn btn-outline" onClick={() => setSt(open, 'new')}><Mail className="h-4 w-4" />{t('admin.markNew')}</button>}
          {open.status !== 'responded' && <button className="btn btn-primary" onClick={() => setSt(open, 'responded')}><CheckCheck className="h-4 w-4" />{t('admin.markResponded')}</button>}
        </>}>
        {open && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2"><Badge color={COLOR[open.status]}>{label(open.status)}</Badge><span className="text-xs text-gray-400">{fmtDateTime(open.createdAt, lang)}</span></div>
            <dl className="grid gap-3 text-sm sm:grid-cols-3">
              <div className="rounded-xl bg-brand-50/60 p-3"><dt className="text-xs text-gray-500">{t('common.fullName')}</dt><dd className="font-medium">{open.fullName}</dd></div>
              <div className="rounded-xl bg-brand-50/60 p-3"><dt className="text-xs text-gray-500">{t('common.email')}</dt><dd className="break-all font-medium"><a className="hover:underline" href={`mailto:${open.email}`}>{open.email}</a></dd></div>
              <div className="rounded-xl bg-brand-50/60 p-3"><dt className="text-xs text-gray-500">{t('common.phone')}</dt><dd className="font-medium">{open.phone ? <a className="inline-flex items-center gap-1 hover:underline" href={`tel:${open.phone}`}><Phone className="h-3 w-3" />{open.phone}</a> : '—'}</dd></div>
            </dl>
            <p className="whitespace-pre-wrap rounded-2xl border border-gray-100 p-4 text-sm leading-relaxed text-gray-800">{open.message}</p>
          </div>
        )}
      </Modal>
      <ConfirmDialog open={!!deleting} onClose={() => setDeleting(null)} onConfirm={del} busy={busy} message={t('admin.deleteMsgMsg')} />
    </div>
  );
}
