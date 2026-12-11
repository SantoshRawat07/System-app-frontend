import { useForm } from 'react-hook-form';
import { useLang } from '../context/LangContext';
import { useToast } from '../context/ToastContext';
import api, { errMsg } from '../services/api';
import { Field, Modal, PasswordInput, Spinner } from './ui';
import { applyServerErrors } from '../utils/format';

export default function PasswordModal({ open, onClose, endpoint }) {
  const { t } = useLang();
  const toast = useToast();
  const { register, handleSubmit, reset, watch, setError, formState: { errors, isSubmitting } } = useForm({ defaultValues: { currentPassword: '', newPassword: '', confirm: '' } });
  const submit = async (v) => {
    try { await api.put(endpoint, { currentPassword: v.currentPassword, newPassword: v.newPassword }); toast.success(t('dash.passChanged')); reset(); onClose(); }
    catch (e) { if (!applyServerErrors(e, setError, t)) toast.error(errMsg(e, t('common.errorGeneric'))); }
  };
  const E = (k) => errors[k]?.message;
  return (
    <Modal open={open} onClose={onClose} title={t('dash.changePassword')}
      footer={<><button className="btn btn-outline" onClick={onClose}>{t('common.cancel')}</button><button form="pw-form" className="btn btn-primary" disabled={isSubmitting}>{isSubmitting && <Spinner className="h-4 w-4" />}{t('common.save')}</button></>}>
      <form id="pw-form" onSubmit={handleSubmit(submit)} noValidate className="space-y-4">
        <Field label={t('dash.currentPassword')} error={E('currentPassword')}><PasswordInput autoComplete="current-password" invalid={!!E('currentPassword')} {...register('currentPassword', { required: t('validation.required') })} /></Field>
        <Field label={t('admin.newPassword')} error={E('newPassword')}><PasswordInput autoComplete="new-password" invalid={!!E('newPassword')} {...register('newPassword', { required: t('validation.required'), minLength: { value: 8, message: t('validation.passMin') }, validate: (v) => (/[A-Za-z]/.test(v) && /[0-9]/.test(v)) || t('validation.passLetterNumber') })} /></Field>
        <Field label={t('common.confirmPassword')} error={E('confirm')}><PasswordInput autoComplete="new-password" invalid={!!E('confirm')} {...register('confirm', { required: t('validation.required'), validate: (v) => v === watch('newPassword') || t('validation.passMatch') })} /></Field>
      </form>
    </Modal>
  );
}
