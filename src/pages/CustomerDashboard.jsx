import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { motion } from 'framer-motion';
import { CalendarDays, Clock, IdCard, KeyRound, Coins, Receipt, ShoppingCart, Users, Mail, MapPin, Pencil, Phone, ShieldCheck, UserCheck, UserRound, Store } from 'lucide-react';
import { useLang } from '../context/LangContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api, { errMsg, toFormData } from '../services/api';
import { useFetch } from '../hooks/useApi';
import { Avatar, Badge, Field, ImageUpload, Modal, PasswordInput, Spinner, StatusBadge } from '../components/ui';
import CustomerBonus from '../components/CustomerBonus';
import { MyOrders } from '../components/market';
import { applyServerErrors, fill, fmtDate, fmtDateTime, fmtMoney, PHONE_RE } from '../utils/format';

const Row = ({ icon: Icon, label, children }) => (
  <div className="flex gap-3 py-3">
    <Icon className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
    <div className="min-w-0"><p className="text-xs text-gray-500">{label}</p><p className="break-words text-sm font-medium text-gray-800">{children || '—'}</p></div>
  </div>
);

function Referrals({ number }) {
  const { t, lang } = useLang();
  const { data } = useFetch('/customer/referrals');
  return (
    <section className="card p-4 sm:p-6">
      <h2 className="font-semibold text-brand-900">{t('mem.myReferrals')}</h2>
      <p className="mt-1 text-sm text-gray-600">{t('mem.yourNumber')}: <span className="font-mono font-semibold text-brand-700">{number}</span></p>
      {data && (!data.items.length ? <p className="mt-3 text-sm text-gray-500">{t('mem.noReferrals')}</p> : (<>
        <dl className="mt-3 grid grid-cols-3 gap-2 text-center">
          {[[t('mem.earnTotal'), data.earnings.total], [t('mem.earnPaid'), data.earnings.paid], [t('mem.earnPending'), data.earnings.pending]].map(([k, v]) => <div key={k} className="rounded-xl bg-brand-50/70 p-2"><dt className="text-[11px] text-gray-500">{k}</dt><dd className="font-bold text-brand-900">{fmtMoney(v, lang)}</dd></div>)}
        </dl>
        <ul className="mt-3 divide-y divide-gray-100">
          {data.items.map((c) => <li key={c._id} className="flex items-center justify-between gap-3 py-2 text-sm"><span className="min-w-0"><span className="font-medium text-gray-900">{c.fullName}</span> <span className="font-mono text-xs text-brand-700">{c.customerNo}</span><span className="block text-[11px] text-gray-400">{t('mem.refSpent')}: {fmtMoney(c.spent, lang)} · {fmtDate(c.createdAt, lang)}</span></span><span className="shrink-0 text-right"><span className="block text-[11px] text-gray-400">{t('mem.refMine')}</span><span className="font-semibold text-brand-900">{fmtMoney(c.mine, lang)}</span></span></li>)}
        </ul>
        <p className="mt-3 text-xs text-gray-500">{fill(t('mem.refEarnNote'), { p: data.earnings.share })}</p>
      </>))}
    </section>
  );
}

function Overview() {
  const { t, lang } = useLang();
  const { customer } = useAuth();
  const bonus = useFetch('/customer/bonus');
  const orders = useFetch('/customer/orders');
  const refs = useFetch('/customer/referrals');
  const b = bonus.data?.bonus;
  const m = customer.memberId;
  const stats = [
    ['/account/bonus', Coins, t('cust.bonusNow'), b ? fmtMoney(b.availableMine, lang) : '…'],
    ['/account/bonus', Receipt, t('cust.purchases'), b ? fmtMoney(b.totalSpent, lang) : '…'],
    ['/account/orders', ShoppingCart, t('cust.navOrders'), orders.data ? orders.data.bought.length : '…'],
    ['/account/referrals', Users, t('cust.navReferrals'), refs.data ? refs.data.items.length : '…'],
  ];
  return (
    <>
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="card flex flex-col items-center gap-5 p-6 text-center sm:flex-row sm:text-left">
        <Avatar src={customer.photo} name={customer.fullName} size="h-20 w-20" text="text-2xl" />
        <div className="flex-1">
          <p className="text-sm text-brand-600">{t('dash.welcome')}</p>
          <h2 className="text-2xl font-bold text-brand-900">{customer.fullName}</h2>
          <p className="font-mono text-sm text-brand-700">{customer.customerNo}</p>
          <div className="mt-2 flex flex-wrap justify-center gap-2 sm:justify-start"><StatusBadge status={customer.status} /><Badge color={m ? 'blue' : customer.referredBy ? 'green' : 'gray'}>{m ? t('dash.typeMember') : customer.referredBy ? `${t('admin.viaCustomer')} · ${customer.referredBy.customerNo}` : t('dash.typeIndependent')}</Badge></div>
        </div>
        <Link to="/market" className="btn btn-primary btn-sm"><Store className="h-4 w-4" />{t('mk.buySell')}</Link>
      </motion.div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map(([to, Icon, label, value]) => (
          <Link key={label} to={to} className="card flex min-w-0 flex-col gap-2 p-4 hover:border-brand-300">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-100 text-brand-700"><Icon className="h-5 w-5" /></span>
            <span className="truncate text-lg font-bold text-brand-900">{value}</span><span className="text-xs text-gray-600">{label}</span>
          </Link>
        ))}
      </div>
    </>
  );
}

function Profile() {
  const { t, lang, field } = useLang();
  const { customer, setCustomer } = useAuth();
  const toast = useToast();
  const [edit, setEdit] = useState(false);
  const [pw, setPw] = useState(false);
  const m = customer.memberId;
  return (
    <>
      <div className="flex flex-wrap justify-end gap-2">
        <button className="btn btn-soft btn-sm" onClick={() => setEdit(true)}><Pencil className="h-4 w-4" />{t('dash.editProfile')}</button>
        <button className="btn btn-outline btn-sm" onClick={() => setPw(true)}><KeyRound className="h-4 w-4" />{t('dash.changePassword')}</button>
      </div>
        <div className="grid gap-6 md:grid-cols-2">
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
              <Row icon={IdCard} label={t('dash.customerNo')}><span className="font-mono">{customer.customerNo}</span></Row>
              {customer.referredBy && <Row icon={IdCard} label={t('auth.referredBy')}>{customer.referredBy.fullName} <span className="font-mono text-xs text-gray-500">{customer.referredBy.customerNo}</span></Row>}
              <Row icon={CalendarDays} label={t('dash.regDate')}>{fmtDate(customer.createdAt, lang)}</Row>
              <Row icon={UserCheck} label={t('dash.regType')}>{m ? t('dash.typeMember') : customer.referredBy ? `${t('admin.viaCustomer')} · ${customer.referredBy.customerNo}` : t('dash.typeIndependent')}</Row>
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
      <EditProfile open={edit} onClose={() => setEdit(false)} customer={customer} onSaved={(c) => { setCustomer(c); setEdit(false); toast.success(t('common.saved')); }} />
      <ChangePassword open={pw} onClose={() => setPw(false)} />
    </>
  );
}

// section comes from the route: overview, orders, bonus, referrals or profile.
export default function CustomerDashboard({ section = 'overview' }) {
  const { customer } = useAuth();
  return (
    <div className="space-y-5">
      {section === 'overview' && <Overview />}
      {section === 'orders' && <MyOrders />}
      {section === 'bonus' && <CustomerBonus />}
      {section === 'referrals' && <Referrals number={customer.customerNo} />}
      {section === 'profile' && <Profile />}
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
