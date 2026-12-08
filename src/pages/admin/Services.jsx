import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Pencil, Plus, ShoppingBasket, Trash2 } from 'lucide-react';
import { useLang } from '../../context/LangContext';
import { useToast } from '../../context/ToastContext';
import { useFetch } from '../../hooks/useApi';
import api, { assetUrl, errMsg, toFormData } from '../../services/api';
import { Badge, ConfirmDialog, EmptyState, ErrorState, Field, ImageUpload, Modal, PageLoader, Spinner } from '../../components/ui';
import { getIcon, ICON_NAMES } from '../../utils/icons';
import { applyServerErrors } from '../../utils/format';

export default function Services() {
  const { t, field } = useLang();
  const toast = useToast();
  const { data, loading, error, reload } = useFetch('/admin/services');
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);

  const toggle = async (s) => {
    try { await api.patch(`/admin/services/${s._id}/toggle`); toast.success(t('common.saved')); reload(); } catch (e) { toast.error(errMsg(e, t('common.errorGeneric'))); }
  };
  const del = async () => {
    setBusy(true);
    try { await api.delete(`/admin/services/${deleting._id}`); toast.success(t('common.deleted')); setDeleting(null); reload(); }
    catch (e) { toast.error(errMsg(e, t('common.errorGeneric'))); } finally { setBusy(false); }
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-end"><button className="btn btn-primary" onClick={() => setEditing({})}><Plus className="h-4 w-4" />{t('admin.addService')}</button></div>
      {loading && !data ? <PageLoader /> : error ? <ErrorState onRetry={reload} /> : !data.items.length ? <div className="card"><EmptyState icon={ShoppingBasket} /></div> : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {data.items.map((s) => {
            const Icon = getIcon(s.icon);
            return (
              <article key={s._id} className={`card flex flex-col overflow-hidden ${s.enabled ? '' : 'opacity-70'}`}>
                {s.image && <img src={assetUrl(s.image)} alt="" className="aspect-[16/7] w-full object-cover" loading="lazy" />}
                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-start gap-3">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-100 text-brand-700"><Icon className="h-5 w-5" /></span>
                    <div className="min-w-0 flex-1"><h3 className="font-semibold text-brand-900">{field(s, 'title')}</h3><p className="text-xs text-gray-400">#{s.order}</p></div>
                    <Badge color={s.enabled ? 'green' : 'gray'}>{s.enabled ? t('admin.published') : t('admin.unpublished')}</Badge>
                  </div>
                  <p className="mt-3 flex-1 text-sm text-gray-600">{field(s, 'description')}</p>
                  <div className="mt-4 flex items-center justify-between gap-2 border-t border-gray-100 pt-3">
                    <label className="flex cursor-pointer items-center gap-2 text-sm text-gray-600">
                      <button role="switch" aria-checked={s.enabled} onClick={() => toggle(s)} className={`relative h-6 w-11 rounded-full transition-colors ${s.enabled ? 'bg-brand-600' : 'bg-gray-300'}`}><span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${s.enabled ? 'left-[22px]' : 'left-0.5'}`} /></button>
                      {s.enabled ? t('common.enabled') : t('common.disabled')}
                    </label>
                    <div className="flex gap-1">
                      <button className="btn btn-ghost btn-sm !px-2" aria-label={t('common.edit')} onClick={() => setEditing(s)}><Pencil className="h-4 w-4" /></button>
                      <button className="btn btn-ghost btn-sm !px-2 text-red-600" aria-label={t('common.delete')} onClick={() => setDeleting(s)}><Trash2 className="h-4 w-4" /></button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
      <ServiceForm key={editing?._id || (editing ? 'new' : 'none')} service={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); reload(); }} />
      <ConfirmDialog open={!!deleting} onClose={() => setDeleting(null)} onConfirm={del} busy={busy} message={<><b>{deleting && field(deleting, 'title')}</b> — {t('admin.deleteServiceMsg')}</>} />
    </div>
  );
}

function ServiceForm({ service, onClose, onSaved }) {
  const { t } = useLang();
  const toast = useToast();
  const isNew = service && !service._id;
  const [image, setImage] = useState(undefined);
  const { register, handleSubmit, watch, setError, formState: { errors, isSubmitting } } = useForm({
    values: service ? {
      titleEn: service.titleEn || '', titleNe: service.titleNe || '', descriptionEn: service.descriptionEn || '', descriptionNe: service.descriptionNe || '',
      detailsEn: service.detailsEn || '', detailsNe: service.detailsNe || '', icon: service.icon || 'ShoppingBasket', order: service.order ?? 0, enabled: service.enabled ?? true,
    } : undefined,
  });
  const E = (k) => errors[k]?.message;
  const Pv = getIcon(watch('icon'));
  const submit = async (v) => {
    const payload = { ...v, image: image || undefined, removeImage: image === null ? 'true' : undefined };
    try {
      if (isNew) await api.post('/admin/services', toFormData(payload)); else await api.put(`/admin/services/${service._id}`, toFormData(payload));
      toast.success(t('common.saved')); onSaved();
    } catch (e) { if (!applyServerErrors(e, setError, t)) toast.error(errMsg(e, t('common.errorGeneric'))); }
  };
  return (
    <Modal open={!!service} wide onClose={onClose} title={isNew ? t('admin.addService') : t('admin.editService')}
      footer={<><button className="btn btn-outline" onClick={onClose}>{t('common.cancel')}</button><button form="service-form" className="btn btn-primary" disabled={isSubmitting}>{isSubmitting && <Spinner className="h-4 w-4" />}{isSubmitting ? t('common.saving') : t('common.save')}</button></>}>
      {service && (
        <form id="service-form" onSubmit={handleSubmit(submit)} noValidate className="grid gap-4 sm:grid-cols-2">
          <Field label={t('admin.titleNe')} error={E('titleNe')}><input lang="ne" className={`input ${E('titleNe') ? 'input-error' : ''}`} {...register('titleNe', { required: t('validation.required') })} /></Field>
          <Field label={t('admin.titleEn')} error={E('titleEn')}><input className={`input ${E('titleEn') ? 'input-error' : ''}`} {...register('titleEn', { required: t('validation.required') })} /></Field>
          <Field label={t('admin.descNe')}><textarea lang="ne" rows={3} maxLength={500} className="input" {...register('descriptionNe')} /></Field>
          <Field label={t('admin.descEn')}><textarea rows={3} maxLength={500} className="input" {...register('descriptionEn')} /></Field>
          <Field label={t('admin.detailsNe')}><textarea lang="ne" rows={4} className="input" {...register('detailsNe')} /></Field>
          <Field label={t('admin.detailsEn')}><textarea rows={4} className="input" {...register('detailsEn')} /></Field>
          <Field label={t('admin.icon')}>
            <div className="flex items-center gap-3"><span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-100 text-brand-700"><Pv className="h-5 w-5" /></span>
              <select className="input" {...register('icon')}>{ICON_NAMES.map((n) => <option key={n}>{n}</option>)}</select></div>
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label={t('admin.order')}><input type="number" className="input" {...register('order')} /></Field>
            <label className="flex cursor-pointer items-end gap-2 pb-3 text-sm"><input type="checkbox" className="h-4 w-4 accent-brand-700" {...register('enabled')} />{t('admin.published')}</label>
          </div>
          <div className="sm:col-span-2"><ImageUpload value={service.image} onChange={setImage} label={t('admin.image')} shape="h-24 w-40" /></div>
        </form>
      )}
    </Modal>
  );
}
