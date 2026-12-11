import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { AlertCircle, IdCard } from 'lucide-react';
import { useLang } from '../../context/LangContext';
import { useAuth } from '../../context/AuthContext';
import AuthShell from '../../components/AuthShell';
import { LanguageSwitcher } from '../../components/brand';
import { Field, PasswordInput, Spinner } from '../../components/ui';
import { errMsg } from '../../services/api';
import { EMAIL_RE } from '../../utils/format';

export default function StaffLogin() {
  const { t } = useLang();
  const { staff, loginStaff } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({ defaultValues: { identifier: '', password: '', remember: false } });
  if (staff) return <Navigate to="/staff" replace />;
  const onSubmit = async (v) => {
    setError('');
    try { await loginStaff(v.identifier.trim(), v.password, v.remember); navigate('/staff', { replace: true }); }
    catch (e) { setError(e.response?.status === 401 ? t('auth.invalid') : errMsg(e, t('common.errorGeneric'))); }
  };
  return (
    <div className="relative">
      <div className="absolute right-4 top-4 z-10"><LanguageSwitcher /></div>
      <div className="[&>div]:min-h-dvh">
        <AuthShell icon={IdCard} title={t('staff.loginTitle')} subtitle={t('staff.loginSub')} footer={<Link to="/" className="font-semibold text-brand-700 hover:underline">{t('auth.backToSite')}</Link>}>
          <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
            {error && <div role="alert" className="flex items-start gap-2 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700"><AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />{error}</div>}
            <Field label={t('common.email')} htmlFor="s-email" error={errors.identifier?.message}>
              <input id="s-email" type="email" autoComplete="username" className={`input ${errors.identifier ? 'input-error' : ''}`} {...register('identifier', { required: t('validation.required'), pattern: { value: EMAIL_RE, message: t('validation.email') } })} />
            </Field>
            <Field label={t('common.password')} htmlFor="s-pass" error={errors.password?.message}>
              <PasswordInput id="s-pass" autoComplete="current-password" invalid={!!errors.password} {...register('password', { required: t('validation.required') })} />
            </Field>
            <label className="flex min-h-9 cursor-pointer items-center gap-2 text-sm text-gray-600"><input type="checkbox" className="h-4 w-4 accent-brand-700" {...register('remember')} />{t('auth.remember')}</label>
            <button type="submit" disabled={isSubmitting} className="btn btn-primary w-full">{isSubmitting && <Spinner className="h-4 w-4" />}{isSubmitting ? t('auth.loggingIn') : t('auth.login')}</button>
          </form>
        </AuthShell>
      </div>
    </div>
  );
}
