import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { UserCheck, UserPlus, UserRound, Users } from 'lucide-react';
import { useLang } from '../context/LangContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useFetch } from '../hooks/useApi';
import AuthShell from '../components/AuthShell';
import { Field, ImageUpload, PasswordInput, SearchSelect, Spinner } from '../components/ui';
import { errMsg, toFormData } from '../services/api';
import { applyServerErrors, EMAIL_RE, PHONE_RE, digits10 } from '../utils/format';

export default function CustomerRegister() {
  const { t, field } = useLang();
  const { registerCustomer } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const { data } = useFetch('/public/member-options');
  const [mode, setMode] = useState('independent'); // 'member' | 'independent'
  const [memberId, setMemberId] = useState('');
  const [memberErr, setMemberErr] = useState('');
  const [refNo, setRefNo] = useState('');
  const [photo, setPhoto] = useState(null);
  const { register, handleSubmit, watch, setError, formState: { errors, isSubmitting } } = useForm({
    defaultValues: { fullName: '', email: '', phone: '', password: '', confirmPassword: '', address: '' },
  });

  const options = useMemo(() => (data?.items || []).map((m) => ({ value: m._id, label: m.fullName, sub: field(m, 'designation'), photo: m.photo })), [data, field]);

  const onSubmit = async (v) => {
    if (mode === 'member' && !memberId) { setMemberErr(t('auth.memberRequired')); return; }
    if (mode === 'customer' && !refNo.trim()) { setMemberErr(t('auth.refRequired')); return; }
    setMemberErr('');
    try {
      await registerCustomer(toFormData({ ...v, memberId: mode === 'member' ? memberId : '', referrerNo: mode === 'customer' ? refNo.trim() : '', photo }));
      toast.success(t('auth.registered'));
      navigate('/account', { replace: true });
    } catch (e) {
      if (e.response?.data?.errors?.referrerNo) setMemberErr(e.response.data.errors.referrerNo);
      else if (!applyServerErrors(e, setError, t)) toast.error(errMsg(e, t('common.errorGeneric')));
    }
  };

  const Option = ({ value, icon: Icon, title, desc }) => (
    <label className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-4 transition ${mode === value ? 'border-brand-600 bg-brand-50 ring-2 ring-brand-100' : 'border-gray-200 hover:border-brand-300'}`}>
      <input type="radio" name="regType" className="mt-1 h-4 w-4 accent-brand-700" checked={mode === value} onChange={() => { setMode(value); setMemberErr(''); }} />
      <span><span className="flex items-center gap-2 font-semibold text-brand-900"><Icon className="h-4 w-4 text-brand-600" />{title}</span><span className="mt-0.5 block text-xs text-gray-500">{desc}</span></span>
    </label>
  );

  return (
    <AuthShell wide icon={UserPlus} title={t('auth.registerTitle')} subtitle={t('auth.registerSub')}
      footer={<>{t('auth.haveAccount')} <Link to="/login" className="font-semibold text-brand-700 hover:underline">{t('auth.login')}</Link></>}>
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
        <fieldset>
          <legend className="label">{t('auth.regOption')}</legend>
          <div className="grid gap-3 sm:grid-cols-3">
            <Option value="member" icon={UserCheck} title={t('auth.optMember')} desc={t('auth.optMemberDesc')} />
            <Option value="customer" icon={Users} title={t('auth.optCustomer')} desc={t('auth.optCustomerDesc')} />
            <Option value="independent" icon={UserRound} title={t('auth.optIndependent')} desc={t('auth.optIndependentDesc')} />
          </div>
          {mode === 'customer' && (
            <div className="mt-3">
              <input value={refNo} onChange={(e) => { setRefNo(e.target.value); setMemberErr(''); }} placeholder="ABRP-C-100" autoCapitalize="characters" className={`input font-mono ${memberErr ? 'input-error' : ''}`} aria-label={t('auth.optCustomer')} />
              {memberErr ? <p role="alert" className="mt-1 text-xs text-red-600">{memberErr}</p> : <p className="mt-1 text-xs text-gray-500">{t('auth.refHint')}</p>}
            </div>
          )}
          {mode === 'member' && (
            <div className="mt-3">
              <SearchSelect options={options} value={memberId} onChange={(v) => { setMemberId(v); setMemberErr(''); }} invalid={!!memberErr} />
              {memberErr && <p role="alert" className="mt-1 text-xs text-red-600">{memberErr}</p>}
            </div>
          )}
        </fieldset>

        <div className="grid gap-5 sm:grid-cols-2">
          <Field label={t('common.fullName')} htmlFor="r-name" error={errors.fullName?.message} className="sm:col-span-2">
            <input id="r-name" autoComplete="name" className={`input ${errors.fullName ? 'input-error' : ''}`} {...register('fullName', { required: t('validation.required'), maxLength: 100 })} />
          </Field>
          <Field label={t('common.email')} htmlFor="r-email" error={errors.email?.message}>
            <input id="r-email" type="email" autoComplete="email" className={`input ${errors.email ? 'input-error' : ''}`} {...register('email', { required: t('validation.required'), pattern: { value: EMAIL_RE, message: t('validation.email') } })} />
          </Field>
          <Field label={t('common.phone')} htmlFor="r-phone" error={errors.phone?.message}>
            <input id="r-phone" type="tel" inputMode="numeric" maxLength={10} onInput={digits10} placeholder="98XXXXXXXX" autoComplete="tel" className={`input ${errors.phone ? 'input-error' : ''}`} {...register('phone', { required: t('validation.required'), pattern: { value: PHONE_RE, message: t('validation.phone') } })} />
          </Field>
          <Field label={t('common.password')} htmlFor="r-pass" error={errors.password?.message}>
            <PasswordInput id="r-pass" autoComplete="new-password" invalid={!!errors.password}
              {...register('password', { required: t('validation.required'), minLength: { value: 8, message: t('validation.passMin') }, validate: (v) => (/[A-Za-z]/.test(v) && /\d/.test(v)) || t('validation.passLetterNumber') })} />
          </Field>
          <Field label={t('common.confirmPassword')} htmlFor="r-pass2" error={errors.confirmPassword?.message}>
            <PasswordInput id="r-pass2" autoComplete="new-password" invalid={!!errors.confirmPassword}
              {...register('confirmPassword', { required: t('validation.required'), validate: (v) => v === watch('password') || t('validation.passMatch') })} />
          </Field>
          <Field label={t('common.address')} htmlFor="r-addr" error={errors.address?.message} className="sm:col-span-2">
            <input id="r-addr" autoComplete="street-address" className={`input ${errors.address ? 'input-error' : ''}`} {...register('address', { required: t('validation.required'), maxLength: 250 })} />
          </Field>
          <div className="sm:col-span-2"><ImageUpload label={`${t('common.photo')} (${t('common.optional')})`} value="" onChange={setPhoto} rounded="rounded-full" /></div>
        </div>
        <button type="submit" disabled={isSubmitting} className="btn btn-primary w-full">{isSubmitting && <Spinner className="h-4 w-4" />}{isSubmitting ? t('auth.creating') : t('auth.createAccount')}</button>
      </form>
    </AuthShell>
  );
}
