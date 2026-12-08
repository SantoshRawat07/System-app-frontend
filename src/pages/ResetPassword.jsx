import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { LockKeyhole } from 'lucide-react';
import { useLang } from '../context/LangContext';
import { useToast } from '../context/ToastContext';
import api, { errMsg } from '../services/api';
import AuthShell from '../components/AuthShell';
import { Field, PasswordInput, Spinner } from '../components/ui';

export default function ResetPassword() {
  const { t } = useLang();
  const toast = useToast();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const { register, handleSubmit, watch, formState: { errors, isSubmitting } } = useForm();
  const onSubmit = async (v) => {
    try { await api.post('/auth/customer/reset-password', { token, password: v.password }); toast.success(t('auth.resetDone')); navigate('/login'); }
    catch (e) { toast.error(errMsg(e, t('common.errorGeneric'))); }
  };
  return (
    <AuthShell icon={LockKeyhole} title={t('auth.resetTitle')} footer={<Link to="/login" className="font-semibold text-brand-700 hover:underline">{t('auth.backToLogin')}</Link>}>
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
        <Field label={t('auth.newPassword')} htmlFor="np" error={errors.password?.message}>
          <PasswordInput id="np" autoComplete="new-password" invalid={!!errors.password}
            {...register('password', { required: t('validation.required'), minLength: { value: 8, message: t('validation.passMin') }, validate: (v) => (/[A-Za-z]/.test(v) && /\d/.test(v)) || t('validation.passLetterNumber') })} />
        </Field>
        <Field label={t('common.confirmPassword')} htmlFor="np2" error={errors.confirm?.message}>
          <PasswordInput id="np2" autoComplete="new-password" invalid={!!errors.confirm} {...register('confirm', { required: t('validation.required'), validate: (v) => v === watch('password') || t('validation.passMatch') })} />
        </Field>
        <button type="submit" disabled={isSubmitting || !token} className="btn btn-primary w-full">{isSubmitting && <Spinner className="h-4 w-4" />}{t('auth.resetBtn')}</button>
      </form>
    </AuthShell>
  );
}
