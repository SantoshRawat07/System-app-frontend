import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { FileText, KeyRound, Languages, UserRound } from 'lucide-react';
import { useLang } from '../../context/LangContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import api, { errMsg } from '../../services/api';
import { Field, PasswordInput, Spinner } from '../../components/ui';
import { applyServerErrors, EMAIL_RE } from '../../utils/format';

export default function Settings() {
  const { t } = useLang();
  const { admin, setAdmin } = useAuth();
  const toast = useToast();

  const prof = useForm({ values: { fullName: admin.fullName, email: admin.email } });
  const pass = useForm();
  const saveProfile = async (v) => {
    try { const { data } = await api.put('/admin/me', v); setAdmin(data.admin); toast.success(t('admin.profileSaved')); }
    catch (e) { if (!applyServerErrors(e, prof.setError, t)) toast.error(errMsg(e, t('common.errorGeneric'))); }
  };
  const savePass = async (v) => {
    try { await api.put('/admin/me/password', { currentPassword: v.currentPassword, newPassword: v.newPassword }); toast.success(t('admin.passwordChanged')); pass.reset(); }
    catch (e) { if (!applyServerErrors(e, pass.setError, t)) toast.error(errMsg(e, t('common.errorGeneric'))); }
  };
  const pe = prof.formState.errors, qe = pass.formState.errors;

  return (
    <div className="grid gap-6 xl:grid-cols-2">
      <form onSubmit={prof.handleSubmit(saveProfile)} noValidate className="card space-y-4 p-6">
        <h2 className="flex items-center gap-2 font-semibold text-brand-900"><UserRound className="h-5 w-5 text-brand-600" />{t('admin.profile')}</h2>
        <Field label={t('common.fullName')} error={pe.fullName?.message}><input className={`input ${pe.fullName ? 'input-error' : ''}`} {...prof.register('fullName', { required: t('validation.required') })} /></Field>
        <Field label={t('common.email')} error={pe.email?.message}><input type="email" className={`input ${pe.email ? 'input-error' : ''}`} {...prof.register('email', { required: t('validation.required'), pattern: { value: EMAIL_RE, message: t('validation.email') } })} /></Field>
        <button className="btn btn-primary" disabled={prof.formState.isSubmitting}>{prof.formState.isSubmitting && <Spinner className="h-4 w-4" />}{t('common.save')}</button>
      </form>

      <form onSubmit={pass.handleSubmit(savePass)} noValidate className="card space-y-4 p-6">
        <h2 className="flex items-center gap-2 font-semibold text-brand-900"><KeyRound className="h-5 w-5 text-brand-600" />{t('admin.changePassword')}</h2>
        <Field label={t('admin.currentPassword')} error={qe.currentPassword?.message}><PasswordInput autoComplete="current-password" invalid={!!qe.currentPassword} {...pass.register('currentPassword', { required: t('validation.required') })} /></Field>
        <Field label={t('admin.newPassword')} error={qe.newPassword?.message}>
          <PasswordInput autoComplete="new-password" invalid={!!qe.newPassword}
            {...pass.register('newPassword', { required: t('validation.required'), minLength: { value: 8, message: t('validation.passMin') }, validate: (v) => (/[A-Za-z]/.test(v) && /\d/.test(v)) || t('validation.passLetterNumber') })} />
        </Field>
        <Field label={t('common.confirmPassword')} error={qe.confirm?.message}>
          <PasswordInput autoComplete="new-password" invalid={!!qe.confirm} {...pass.register('confirm', { required: t('validation.required'), validate: (v) => v === pass.getValues('newPassword') || t('validation.passMatch') })} />
        </Field>
        <button className="btn btn-primary" disabled={pass.formState.isSubmitting}>{pass.formState.isSubmitting && <Spinner className="h-4 w-4" />}{t('common.save')}</button>
      </form>

      <section className="card p-6 xl:col-span-2">
        <h2 className="mb-1 flex items-center gap-2 font-semibold text-brand-900"><Languages className="h-5 w-5 text-brand-600" />{t('admin.websiteSettings')} · {t('admin.manageLang')}</h2>
        <p className="text-sm text-gray-600">{t('admin.manageLangDesc')}</p>
        <Link to="/admin/content" className="btn btn-soft mt-4"><FileText className="h-4 w-4" />{t('admin.goContent')}</Link>
      </section>
    </div>
  );
}
