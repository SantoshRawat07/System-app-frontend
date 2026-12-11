import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { AlertCircle, IdCard, Landmark, LogIn, ShieldCheck } from 'lucide-react';
import { useLang } from '../context/LangContext';
import { EMAIL_RE, PHONE_RE } from '../utils/format';
import { useAuth } from '../context/AuthContext';
import AuthShell from '../components/AuthShell';
import { Field, PasswordInput, Spinner } from '../components/ui';
import { errMsg } from '../services/api';

export default function CustomerLogin() {
  const { t } = useLang();
  const { loginCustomer } = useAuth();
  const navigate = useNavigate();
  const loc = useLocation();
  const [error, setError] = useState('');
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({ defaultValues: { identifier: '', password: '', remember: false } });

  const onSubmit = async (v) => {
    setError('');
    try { await loginCustomer(v.identifier.trim(), v.password, v.remember); navigate(loc.state?.from || '/account', { replace: true }); }
    catch (e) { setError(e.response?.status === 401 ? t('auth.invalid') : errMsg(e, t('common.errorGeneric'))); }
  };
  return (
    <AuthShell icon={LogIn} title={t('auth.customerLogin')} subtitle={t('auth.loginSub')}
      footer={<>
        {t('auth.noAccount')} <Link to="/register" className="font-semibold text-brand-700 hover:underline">{t('auth.register')}</Link>
        <div className="mt-4 flex flex-wrap items-center justify-center gap-x-6 gap-y-1 border-t border-gray-100 pt-4">
          <Link to="/member/login" className="inline-flex min-h-9 items-center gap-1.5 font-semibold text-brand-700 hover:underline"><Landmark className="h-4 w-4" />{t('mem.loginLink')}</Link>
          <Link to="/staff/login" className="inline-flex min-h-9 items-center gap-1.5 font-semibold text-brand-700 hover:underline"><IdCard className="h-4 w-4" />{t('staff.loginLink')}</Link>
          <Link to="/admin/login" className="inline-flex min-h-9 items-center gap-1.5 font-semibold text-brand-700 hover:underline"><ShieldCheck className="h-4 w-4" />{t('auth.adminLogin')}</Link>
        </div>
      </>}>
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
        {error && <div role="alert" className="flex items-start gap-2 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700"><AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />{error}</div>}
        <Field label={t('auth.identifier')} htmlFor="identifier" error={errors.identifier?.message}>
          <input id="identifier" autoComplete="username" className={`input ${errors.identifier ? 'input-error' : ''}`} {...register('identifier', { required: t('validation.required'), validate: (v) => v.includes('@') ? EMAIL_RE.test(v.trim()) || t('validation.email') : PHONE_RE.test(v.trim()) || t('validation.phone') })} />
        </Field>
        <Field label={t('common.password')} htmlFor="password" error={errors.password?.message}>
          <PasswordInput id="password" autoComplete="current-password" invalid={!!errors.password} {...register('password', { required: t('validation.required') })} />
        </Field>
        <div className="flex items-center justify-between gap-3 text-sm">
          <label className="flex min-h-9 cursor-pointer items-center gap-2 text-gray-600"><input type="checkbox" className="h-4 w-4 rounded accent-brand-700" {...register('remember')} />{t('auth.remember')}</label>
          <Link to="/forgot-password" className="font-medium text-brand-700 hover:underline">{t('auth.forgot')}</Link>
        </div>
        <button type="submit" disabled={isSubmitting} className="btn btn-primary w-full">{isSubmitting && <Spinner className="h-4 w-4" />}{isSubmitting ? t('auth.loggingIn') : t('auth.login')}</button>
      </form>
    </AuthShell>
  );
}
