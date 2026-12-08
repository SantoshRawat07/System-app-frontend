import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { ArrowDown, ArrowUp, Pencil, Plus, Target, Trash2 } from 'lucide-react';
import { useLang } from '../../context/LangContext';
import { useContent } from '../../context/ContentContext';
import { useToast } from '../../context/ToastContext';
import api, { errMsg } from '../../services/api';
import { ConfirmDialog, EmptyState, ErrorState, Field, Modal, PageLoader, Spinner } from '../../components/ui';
import { getIcon, ICON_NAMES, objectiveIcon } from '../../utils/icons';

export default function Objectives() {
  const { t, pick } = useLang();
  const { setContent } = useContent();
  const toast = useToast();
  const [about, setAbout] = useState(null);
  const [error, setError] = useState(false);
  const [editing, setEditing] = useState(null); // index, or -1 for new
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = () => { setError(false); api.get('/admin/content').then((r) => setAbout(r.data.content.about)).catch(() => setError(true)); };
  useEffect(load, []);
  if (error) return <ErrorState onRetry={load} />;
  if (!about) return <PageLoader />;
  const list = about.objectives || [];

  // Every change is saved to the database immediately.
  const save = async (patch) => {
    setBusy(true);
    try {
      const { data } = await api.put('/admin/content', { about: patch });
      setAbout(data.content.about); setContent(data.content); toast.success(t('common.saved'));
      return true;
    } catch (e) { toast.error(errMsg(e, t('common.errorGeneric'))); return false; } finally { setBusy(false); }
  };
  // Keep each card's icon fixed when the order changes.
  const withIcons = () => list.map((o, i) => ({ ...o, icon: objectiveIcon(o, i) }));
  const move = (i, step) => { const next = withIcons(); [next[i], next[i + step]] = [next[i + step], next[i]]; save({ objectives: next }); };
  const remove = async () => { if (await save({ objectives: withIcons().filter((_, i) => i !== deleting) })) setDeleting(null); };
  const submit = async (item) => {
    const next = withIcons();
    if (editing === -1) next.push(item); else next[editing] = item;
    if (await save({ objectives: next })) setEditing(null);
  };

  return (
    <div className="space-y-5">
      <SectionTitle title={about.labels.objectives} busy={busy} onSave={(title) => save({ labels: { objectives: title } })} />
      <div className="flex justify-end"><button className="btn btn-primary" onClick={() => setEditing(-1)}><Plus className="h-4 w-4" />{t('admin.addObjective')}</button></div>

      {!list.length ? <div className="card"><EmptyState icon={Target} /></div> : (
        <ol className="space-y-3">
          {list.map((o, i) => {
            const Icon = getIcon(objectiveIcon(o, i));
            return (
              <li key={i} className="card flex flex-col gap-3 p-4 sm:flex-row sm:items-start">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-100 text-brand-700"><Icon className="h-5 w-5" /></span>
                <div className="min-w-0 flex-1"><p className="text-xs text-gray-400">#{i + 1}</p><p className="text-sm text-gray-800">{pick(o)}</p></div>
                <div className="flex justify-end gap-1">
                  <button className="btn btn-ghost btn-sm !px-2" aria-label={t('admin.moveUp')} title={t('admin.moveUp')} disabled={busy || i === 0} onClick={() => move(i, -1)}><ArrowUp className="h-4 w-4" /></button>
                  <button className="btn btn-ghost btn-sm !px-2" aria-label={t('admin.moveDown')} title={t('admin.moveDown')} disabled={busy || i === list.length - 1} onClick={() => move(i, 1)}><ArrowDown className="h-4 w-4" /></button>
                  <button className="btn btn-ghost btn-sm !px-2" aria-label={t('common.edit')} title={t('common.edit')} onClick={() => setEditing(i)}><Pencil className="h-4 w-4" /></button>
                  <button className="btn btn-ghost btn-sm !px-2 text-red-600" aria-label={t('common.delete')} title={t('common.delete')} onClick={() => setDeleting(i)}><Trash2 className="h-4 w-4" /></button>
                </div>
              </li>
            );
          })}
        </ol>
      )}

      {editing !== null && (
        <ObjectiveForm
          item={editing === -1 ? null : { ...list[editing], icon: objectiveIcon(list[editing], editing) }}
          defaultIcon={objectiveIcon(null, list.length)} busy={busy} onClose={() => setEditing(null)} onSubmit={submit} />
      )}
      <ConfirmDialog open={deleting !== null} onClose={() => setDeleting(null)} onConfirm={remove} busy={busy}
        message={<><b className="line-clamp-2">{deleting !== null && pick(list[deleting])}</b>{t('admin.deleteObjectiveMsg')}</>} />
    </div>
  );
}

function SectionTitle({ title, busy, onSave }) {
  const { t } = useLang();
  const { register, handleSubmit, formState: { errors } } = useForm({ values: { ne: title?.ne || '', en: title?.en || '' } });
  return (
    <form onSubmit={handleSubmit(onSave)} noValidate className="card grid gap-3 p-5 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
      {['ne', 'en'].map((l) => (
        <Field key={l} label={`${t('admin.sectionTitle')} — ${t(`admin.${l}`)}`} error={errors[l]?.message}>
          <input lang={l} className={`input ${errors[l] ? 'input-error' : ''}`} {...register(l, { required: t('validation.required') })} />
        </Field>
      ))}
      <button className="btn btn-soft" disabled={busy}>{t('common.save')}</button>
    </form>
  );
}

function ObjectiveForm({ item, defaultIcon, busy, onClose, onSubmit }) {
  const { t } = useLang();
  const { register, handleSubmit, watch, formState: { errors } } = useForm({ defaultValues: { ne: item?.ne || '', en: item?.en || '', icon: item?.icon || defaultIcon } });
  const Preview = getIcon(watch('icon'));
  const rules = { validate: (v) => !!v.trim() || t('validation.required') };
  return (
    <Modal open onClose={onClose} wide title={item ? t('admin.editObjective') : t('admin.addObjective')}
      footer={<><button className="btn btn-outline" onClick={onClose}>{t('common.cancel')}</button><button form="objective-form" className="btn btn-primary" disabled={busy}>{busy && <Spinner className="h-4 w-4" />}{t('common.save')}</button></>}>
      <form id="objective-form" onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        {['ne', 'en'].map((l) => (
          <Field key={l} label={`${t('admin.objectiveText')} — ${t(`admin.${l}`)}`} error={errors[l]?.message}>
            <textarea lang={l} rows={4} className={`input ${errors[l] ? 'input-error' : ''}`} {...register(l, rules)} />
          </Field>
        ))}
        <Field label={t('admin.icon')}>
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-100 text-brand-700"><Preview className="h-5 w-5" /></span>
            <select className="input" {...register('icon')}>{ICON_NAMES.map((n) => <option key={n}>{n}</option>)}</select>
          </div>
        </Field>
      </form>
    </Modal>
  );
}
