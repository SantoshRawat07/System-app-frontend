import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { CheckCircle2, KeyRound } from 'lucide-react';
import { useLang } from '../context/LangContext';
import { useToast } from '../context/ToastContext';
import api, { errMsg } from '../services/api';
import AuthShell from '../components/AuthShell';
import { Field, Spinner } from '../components/ui';

export default function ForgotPassword() {
  const { t } = useLang();
  const toast = useToast();
  const [done, setDone] = useState(null);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm();
  const onSubmit = async (v) => {
    try { const { data } = await api.post('/auth/customer/forgot-password', { identifier: v.identifier.trim() }); setDone(data); }
    catch (e) { toast.error(errMsg(e, t('common.errorGeneric'))); }
  };
  return (
    <AuthShell icon={KeyRound} title={t('auth.forgotTitle')} subtitle={t('auth.forgotSub')} footer={<Link to="/login" className="font-semibold text-brand-700 hover:underline">{t('auth.backToLogin')}</Link>}>
      {done ? (
        <div className="space-y-4" role="status">
          <div className="flex gap-2 rounded-xl bg-brand-50 px-4 py-3 text-sm text-brand-800"><CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" />{t('auth.forgotSent')}</div>
          {done.devLink && <p className="break-all rounded-xl bg-amber-50 p-3 text-xs text-amber-900">{t('auth.devLink')} <a className="font-semibold underline" href={done.devLink.replace(/^https?:\/\/[^/]+/, '')}>{done.devLink}</a></p>}
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
          <Field label={t('auth.identifier')} htmlFor="fp-id" error={errors.identifier?.message}>
            <input id="fp-id" className={`input ${errors.identifier ? 'input-error' : ''}`} {...register('identifier', { required: t('validation.required') })} />
          </Field>
          <button type="submit" disabled={isSubmitting} className="btn btn-primary w-full">{isSubmitting && <Spinner className="h-4 w-4" />}{t('auth.sendLink')}</button>
        </form>
      )}
    </AuthShell>
  );
}
