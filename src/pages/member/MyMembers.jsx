import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link2, UserPlus, Users, Wallet } from 'lucide-react';
import { useLang } from '../../context/LangContext';
import { useToast } from '../../context/ToastContext';
import { useFetch } from '../../hooks/useApi';
import api, { errMsg } from '../../services/api';
import { Avatar, Badge, EmptyState, ErrorState, Field, Modal, PageLoader, PasswordInput, Spinner } from '../../components/ui';
import { EMAIL_RE, PHONE_RE, applyServerErrors, fmtMoney } from '../../utils/format';

function AddCustomer({ open, onClose, onSaved }) {
  const { t } = useLang();
  const toast = useToast();
  const { register, handleSubmit, reset, setError, formState: { errors, isSubmitting } } = useForm({ defaultValues: { fullName: '', email: '', phone: '', address: '', password: '' } });
  const E = (k) => errors[k]?.message;
  const submit = async (v) => {
    try { await api.post('/member/customers', v); toast.success(t('mem.added')); reset(); onSaved(); onClose(); }
    catch (e) { if (!applyServerErrors(e, setError, t)) toast.error(errMsg(e, t('common.errorGeneric'))); }
  };
  const inp = (k) => `input ${E(k) ? 'input-error' : ''}`;
  return (
    <Modal open={open} onClose={onClose} title={t('mem.addTitle')}
      footer={<><button className="btn btn-outline" onClick={onClose}>{t('common.cancel')}</button><button form="add-cust" className="btn btn-primary" disabled={isSubmitting}>{isSubmitting && <Spinner className="h-4 w-4" />}{isSubmitting ? t('common.saving') : t('common.save')}</button></>}>
      <form id="add-cust" onSubmit={handleSubmit(submit)} noValidate className="space-y-4">
        <p className="text-xs text-gray-500">{t('mem.addNote')}</p>
        <Field label={t('common.fullName')} error={E('fullName')}><input className={inp('fullName')} {...register('fullName', { required: t('validation.required') })} /></Field>
        <Field label={t('common.email')} error={E('email')}><input type="email" autoComplete="off" className={inp('email')} {...register('email', { required: t('validation.required'), pattern: { value: EMAIL_RE, message: t('validation.email') } })} /></Field>
        <Field label={t('common.phone')} error={E('phone')}><input type="tel" className={inp('phone')} {...register('phone', { required: t('validation.required'), pattern: { value: PHONE_RE, message: t('validation.phone') } })} /></Field>
        <Field label={t('common.address')} error={E('address')}><input className={inp('address')} {...register('address', { required: t('validation.required') })} /></Field>
        <Field label={t('common.password')} error={E('password')}>
          <PasswordInput autoComplete="new-password" invalid={!!E('password')} {...register('password', { required: t('validation.required'), minLength: { value: 8, message: t('validation.passMin') }, validate: (v) => (/[A-Za-z]/.test(v) && /[0-9]/.test(v)) || t('validation.passLetterNumber') })} />
        </Field>
      </form>
    </Modal>
  );
}

export default function MyMembers() {
  const { t, lang } = useLang();
  const [adding, setAdding] = useState(false);
  const team = useFetch('/member/team');
  const custs = useFetch('/member/customers', { scope: 'team' });
  return (
    <div className="space-y-5">
      <section className="card p-4 sm:p-6">
        <h2 className="flex items-center gap-2 font-semibold text-brand-900"><Link2 className="h-5 w-5 text-brand-600" />{t('mem.bridgeTitle')}</h2>
        {team.error ? <ErrorState onRetry={team.reload} /> : !team.data ? <PageLoader /> : (<>
          <p className="mt-2 text-sm text-gray-600">
            {team.data.bridge ? <>{t('mem.yourBridge')}: <b className="text-brand-900">{team.data.bridge.fullName}</b> <span className="font-mono text-xs text-brand-700">{team.data.bridge.memberCode}</span></> : t('mem.noBridge')}
          </p>
          {!team.data.items.length ? <p className="mt-3 text-sm text-gray-500">{t('mem.noTeam')}</p> : (
            <ul className="mt-3 grid gap-2 sm:grid-cols-2">
              {team.data.items.map((m) => (
                <li key={m._id} className="flex items-center gap-3 rounded-xl bg-brand-50/70 p-3">
                  <Avatar src={m.photo} name={m.fullName} />
                  <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium text-gray-900">{m.fullName}</p><p className="font-mono text-xs text-brand-700">{m.memberCode}</p></div>
                  <Badge color={m.direct ? 'blue' : 'gray'}>{m.customerCount} {t('mem.customersShort')}</Badge>
                </li>
              ))}
            </ul>
          )}
        </>)}
      </section>

      <section className="card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 p-4 sm:px-6">
          <div><h2 className="flex items-center gap-2 font-semibold text-brand-900"><Users className="h-5 w-5 text-brand-600" />{t('mem.myCustomers')}</h2><p className="mt-0.5 text-xs text-gray-500">{t('mem.chainNote')}</p></div>
          <button className="btn btn-primary btn-sm" onClick={() => setAdding(true)}><UserPlus className="h-4 w-4" />{t('mem.addCustomer')}</button>
        </div>
        {custs.error ? <ErrorState onRetry={custs.reload} /> : !custs.data ? <PageLoader /> : !custs.data.items.length ? <EmptyState icon={Wallet} title={t('mem.noCustomers')} /> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[440px] text-sm">
              <thead className="border-y border-gray-100 bg-brand-50/60"><tr>
                <th className="th">{t('mem.colCustomer')}</th><th className="th hidden sm:table-cell">{t('mem.colOwner')}</th><th className="th text-right">{t('mem.colSpent')}</th>
                <th className="th hidden text-right sm:table-cell">{t('bonus.memberBonusRate')}</th><th className="th hidden text-right sm:table-cell">{t('bonus.rep')}</th><th className="th text-right">{t('bonus.memberTotal')}</th>
              </tr></thead>
              <tbody className="divide-y divide-gray-100">
                {custs.data.items.map((c) => (
                  <tr key={c._id}>
                    <td className="td" style={{ paddingLeft: `${1 + c.level * 1.25}rem` }}>
                      <p className="font-medium text-gray-900">{c.level > 0 && <span className="mr-1 text-brand-400">└</span>}{c.fullName}</p>
                      <p className="font-mono text-xs text-brand-700">{c.customerNo}</p>
                      {c.via && <p className="text-[11px] text-gray-400">{t('mem.via')}: {c.via.fullName} ({c.via.customerNo})</p>}
                    </td>
                    <td className="td hidden sm:table-cell">{c.own ? <Badge color="green">{t('mem.mine')}</Badge> : <span className="text-xs text-gray-600">{c.owner?.fullName}</span>}</td>
                    <td className="td whitespace-nowrap text-right">{fmtMoney(c.spent, lang)}</td>
                    <td className="td hidden text-right sm:table-cell">{fmtMoney(c.memberBonus, lang)}</td><td className="td hidden text-right sm:table-cell">{fmtMoney(c.rep, lang)}</td>
                    <td className="td whitespace-nowrap text-right font-semibold">{c.own ? fmtMoney(c.mine, lang) : '—'}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="border-t-2 border-brand-100 bg-brand-50/60 font-bold text-brand-900"><tr>
                <td className="td hidden sm:table-cell" /><td className="td">{t('mem.total')}</td><td className="td whitespace-nowrap text-right">{fmtMoney(custs.data.totals.spent, lang)}</td>
                <td className="td hidden text-right sm:table-cell">{fmtMoney(custs.data.totals.memberBonus, lang)}</td><td className="td hidden text-right sm:table-cell">{fmtMoney(custs.data.totals.rep, lang)}</td><td className="td whitespace-nowrap text-right">{fmtMoney(custs.data.totals.mine, lang)}</td>
              </tr></tfoot>
            </table>
          </div>
        )}
      </section>
      <AddCustomer open={adding} onClose={() => setAdding(false)} onSaved={() => { custs.reload(); team.reload(); }} />
    </div>
  );
}
