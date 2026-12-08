import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { motion } from 'framer-motion';
import { CalendarDays, Clock, KeyRound, LogOut, Mail, MapPin, Pencil, Phone, ShieldCheck, UserCheck, UserRound } from 'lucide-react';
import { useLang } from '../context/LangContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api, { errMsg, toFormData } from '../services/api';
import { Avatar, Badge, Field, ImageUpload, Modal, PasswordInput, Spinner, StatusBadge } from '../components/ui';
import { applyServerErrors, fmtDate, fmtDateTime, PHONE_RE } from '../utils/format';

const Row = ({ icon: Icon, label, children }) => (
  <div className="flex gap-3 py-3">
    <Icon className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
    <div className="min-w-0"><p className="text-xs text-gray-500">{label}</p><p className="break-words text-sm font-medium text-gray-800">{children || '—'}</p></div>
  </div>
);

export default function CustomerDashboard() {
  const { t, lang, field } = useLang();
  const { customer, setCustomer, logoutCustomer } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [edit, setEdit] = useState(false);
  const [pw, setPw] = useState(false);
  const m = customer.memberId;

  const logout = () => { logoutCustomer(); navigate('/'); };
  return (
    <div className="bg-brand-50/60 px-4 py-8 sm:px-6 md:py-12">
      <div className="container-x max-w-5xl">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="card flex flex-col items-center gap-5 p-6 text-center sm:flex-row sm:text-left">
          <Avatar src={customer.photo} name={customer.fullName} size="h-20 w-20" text="text-2xl" />
          <div className="flex-1">
            <p className="text-sm text-brand-600">{t('dash.welcome')}</p>
            <h1 className="text-2xl font-bold text-brand-900">{customer.fullName}</h1>
            <div className="mt-2 flex flex-wrap justify-center gap-2 sm:justify-start"><StatusBadge status={customer.status} /><Badge color={m ? 'blue' : 'gray'}>{m ? t('dash.typeMember') : t('dash.typeIndependent')}</Badge></div>
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            <button className="btn btn-soft btn-sm" onClick={() => setEdit(true)}><Pencil className="h-4 w-4" />{t('dash.editProfile')}</button>
            <button className="btn btn-outline btn-sm" onClick={() => setPw(true)}><KeyRound className="h-4 w-4" />{t('dash.changePassword')}</button>
            <button className="btn btn-outline btn-sm text-red-600" onClick={logout}><LogOut className="h-4 w-4" />{t('common.logout')}</button>
          </div>
        </motion.div>

        <div className="mt-6 grid gap-6 md:grid-cols-2">
          <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 }} className="card p-6">
            <h2 className="mb-2 font-semibold text-brand-900">{t('dash.profile')}</h2>
            <div className="divide-y divide-gray-100">
              <Row icon={UserRound} label={t('common.fullName')}>{customer.fullName}</Row>
              <Row icon={Mail} label={t('common.email')}>{customer.email}</Row>
              <Row icon={Phone} label={t('common.phone')}>{customer.phone}</Row>
              <Row icon={MapPin} label={t('common.address')}>{customer.address}</Row>
            </div>
          </motion.section>

          <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.14 }} className="card p-6">
            <h2 className="mb-2 font-semibold text-brand-900">{t('dash.regInfo')}</h2>
            <div className="divide-y divide-gray-100">
              <Row icon={CalendarDays} label={t('dash.regDate')}>{fmtDate(customer.createdAt, lang)}</Row>
              <Row icon={UserCheck} label={t('dash.regType')}>{m ? t('dash.typeMember') : t('dash.typeIndependent')}</Row>
              <Row icon={ShieldCheck} label={t('dash.accountStatus')}><StatusBadge status={customer.status} /></Row>
              <Row icon={Clock} label={t('dash.lastLogin')}>{fmtDateTime(customer.lastLoginAt, lang)}</Row>
            </div>
          </motion.section>

          <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="card p-6 md:col-span-2">
            <h2 className="mb-4 font-semibold text-brand-900">{t('dash.assigned')}</h2>
            {m ? (
              <div className="flex flex-wrap items-center gap-4">
                <Avatar src={m.photo} name={m.fullName} size="h-16 w-16" text="text-xl" />
                <div className="min-w-0 flex-1"><p className="text-lg font-semibold text-gray-900">{m.fullName}</p><p className="text-sm text-brand-600">{field(m, 'designation')}</p></div>
                <div className="flex gap-2">
                  {m.phone && <a className="btn btn-soft btn-sm" href={`tel:${m.phone}`}><Phone className="h-4 w-4" />{m.phone}</a>}
                  {m.email && <a className="btn btn-soft btn-sm" href={`mailto:${m.email}`}><Mail className="h-4 w-4" />{m.email}</a>}
                </div>
              </div>
            ) : <p className="text-sm text-gray-500">{t('dash.noMember')}</p>}
          </motion.section>
        </div>
      </div>
      <EditProfile open={edit} onClose={() => setEdit(false)} customer={customer} onSaved={(c) => { setCustomer(c); setEdit(false); toast.success(t('common.saved')); }} />
      <ChangePassword open={pw} onClose={() => setPw(false)} />
    </div>
  );
}

function EditProfile({ open, onClose, customer, onSaved }) {
  const { t } = useLang();
  const toast = useToast();
  const [photo, setPhoto] = useState(undefined);
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm({ values: { fullName: customer.fullName, phone: customer.phone, address: customer.address } });
  const submit = async (v) => {
    try { const { data } = await api.put('/customer/me', toFormData({ ...v, photo: photo || undefined })); onSaved(data.customer); }
    catch (e) { if (!applyServerErrors(e, setError, t)) toast.error(errMsg(e, t('common.errorGeneric'))); }
  };
  return (
    <Modal open={open} onClose={onClose} title={t('dash.editProfile')}
      footer={<><button className="btn btn-outline" onClick={onClose}>{t('common.cancel')}</button><button form="edit-profile" className="btn btn-primary" disabled={isSubmitting}>{isSubmitting && <Spinner className="h-4 w-4" />}{t('common.save')}</button></>}>
      <form id="edit-profile" onSubmit={handleSubmit(submit)} noValidate className="space-y-4">
        <ImageUpload value={customer.photo} onChange={setPhoto} label={t('common.photo')} rounded="rounded-full" />
        <Field label={t('common.fullName')} error={errors.fullName?.message}><input className={`input ${errors.fullName ? 'input-error' : ''}`} {...register('fullName', { required: t('validation.required') })} /></Field>
        <Field label={t('common.phone')} error={errors.phone?.message}><input type="tel" className={`input ${errors.phone ? 'input-error' : ''}`} {...register('phone', { required: t('validation.required'), pattern: { value: PHONE_RE, message: t('validation.phone') } })} /></Field>
        <Field label={t('common.address')} error={errors.address?.message}><input className={`input ${errors.address ? 'input-error' : ''}`} {...register('address', { required: t('validation.required') })} /></Field>
      </form>
    </Modal>
  );
}

function ChangePassword({ open, onClose }) {
  const { t } = useLang();
  const toast = useToast();
  const { register, handleSubmit, reset, setError, formState: { errors, isSubmitting } } = useForm();
  const submit = async (v) => {
    try { await api.put('/customer/me/password', { currentPassword: v.currentPassword, newPassword: v.newPassword }); toast.success(t('dash.passChanged')); reset(); onClose(); }
    catch (e) { if (!applyServerErrors(e, setError, t)) toast.error(errMsg(e, t('common.errorGeneric'))); }
  };
  return (
    <Modal open={open} onClose={onClose} title={t('dash.changePassword')}
      footer={<><button className="btn btn-outline" onClick={onClose}>{t('common.cancel')}</button><button form="chg-pass" className="btn btn-primary" disabled={isSubmitting}>{isSubmitting && <Spinner className="h-4 w-4" />}{t('common.save')}</button></>}>
      <form id="chg-pass" onSubmit={handleSubmit(submit)} noValidate className="space-y-4">
        <Field label={t('dash.currentPassword')} error={errors.currentPassword?.message}><PasswordInput autoComplete="current-password" invalid={!!errors.currentPassword} {...register('currentPassword', { required: t('validation.required') })} /></Field>
        <Field label={t('auth.newPassword')} error={errors.newPassword?.message}>
          <PasswordInput autoComplete="new-password" invalid={!!errors.newPassword}
            {...register('newPassword', { required: t('validation.required'), minLength: { value: 8, message: t('validation.passMin') }, validate: (v) => (/[A-Za-z]/.test(v) && /\d/.test(v)) || t('validation.passLetterNumber') })} />
        </Field>
      </form>
    </Modal>
  );
}
