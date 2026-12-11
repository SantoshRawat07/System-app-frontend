import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Banknote, Calculator, Plus } from 'lucide-react';
import { useLang } from '../../context/LangContext';
import { useToast } from '../../context/ToastContext';
import { useFetch } from '../../hooks/useApi';
import api, { errMsg } from '../../services/api';
import { Badge, EmptyState, ErrorState, Field, Modal, PageLoader, Spinner } from '../../components/ui';
import { EMAIL_RE, PHONE_RE, applyServerErrors, fill, fmtDate, fmtMoney } from '../../utils/format';
import { Stat } from './Overview';
import { byYear, grow } from '../../utils/interest';

export const INV_COLOR = { pending: 'amber', active: 'green', closed: 'gray' };

function AddInvestor({ open, onClose, onSaved }) {
  const { t } = useLang();
  const toast = useToast();
  const { register, handleSubmit, reset, setError, formState: { errors, isSubmitting } } = useForm({ defaultValues: { fullName: '', phone: '', email: '', address: '', amount: '', note: '' } });
  const E = (k) => errors[k]?.message;
  const submit = async (v) => {
    try { await api.post('/member/investors', { ...v, amount: Number(v.amount) || 0 }); toast.success(t('inv.added')); reset(); onSaved(); onClose(); }
    catch (e) { if (!applyServerErrors(e, setError, t)) toast.error(errMsg(e, t('common.errorGeneric'))); }
  };
  return (
    <Modal open={open} onClose={onClose} title={t('inv.add')}
      footer={<><button className="btn btn-outline" onClick={onClose}>{t('common.cancel')}</button><button form="inv-form" className="btn btn-primary" disabled={isSubmitting}>{isSubmitting && <Spinner className="h-4 w-4" />}{isSubmitting ? t('common.saving') : t('common.save')}</button></>}>
      <form id="inv-form" onSubmit={handleSubmit(submit)} noValidate className="space-y-4">
        <p className="text-xs text-gray-500">{t('inv.addNote')}</p>
        <Field label={t('common.fullName')} error={E('fullName')}><input className={`input ${E('fullName') ? 'input-error' : ''}`} {...register('fullName', { required: t('validation.required') })} /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t('common.phone')} error={E('phone')} optional><input type="tel" className="input" {...register('phone', { validate: (v) => !v || PHONE_RE.test(v) || t('validation.phone') })} /></Field>
          <Field label={t('common.email')} error={E('email')} optional><input type="email" className="input" {...register('email', { validate: (v) => !v || EMAIL_RE.test(v) || t('validation.email') })} /></Field>
        </div>
        <Field label={t('common.address')} optional><input className="input" {...register('address')} /></Field>
        <Field label={t('inv.amount')} error={E('amount')} hint={t('inv.amountHint')}><input type="number" min="0" step="any" inputMode="decimal" className="input" {...register('amount', { required: t('validation.required'), min: { value: 0, message: t('validation.required') } })} /></Field>
        <Field label={t('sav.note')} optional><textarea rows={2} maxLength={500} className="input" {...register('note')} /></Field>
      </form>
    </Modal>
  );
}

// What an investment would earn over the years: the investor's part and the member's part (as Bajar Pratinidhi).
const SHARE = { investor: 70, mine: 11 };
const r2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

function ProfitCalculator({ investors }) {
  const { t, lang } = useLang();
  const [who, setWho] = useState('');
  const [amount, setAmount] = useState('');
  const [rate, setRate] = useState(1.5);
  const [years, setYears] = useState(1);
  const money = Math.max(Number(amount) || 0, 0);
  const n = Math.min(Math.max(Math.floor(Number(years) || 0), 0), 30);
  // Profit compounded yearly.
  const rows = byYear(grow({ initial: money, monthlyRate: Math.max(Number(rate) || 0, 0) / 1200, capEvery: 12, deposit: 0, depositEvery: 1, months: n * 12 }))
    .map((r) => ({ n: r.n, profit: r.accrued, mine: r2((r.accrued * SHARE.mine) / 100), investor: r2((r.accrued * SHARE.investor) / 100) }));
  const end = rows[rows.length - 1] || { profit: 0, mine: 0, investor: 0 };
  const choose = (id) => { setWho(id); const i = investors.find((x) => x._id === id); if (i) setAmount(String(i.amount)); };
  const cell = 'td whitespace-nowrap text-right';
  const mine = `${t('inv.myProfit')} (${SHARE.mine}%)`, theirs = `${t('inv.theirProfit')} (${SHARE.investor}%)`;

  return (
    <section className="card overflow-hidden">
      <div className="p-4 sm:px-6">
        <h2 className="flex items-center gap-2 font-semibold text-brand-900"><Calculator className="h-5 w-5 text-brand-600" />{t('inv.calcTitle')}</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-4">
          <Field label={t('inv.investor')}><select className="input" value={who} onChange={(e) => choose(e.target.value)}><option value="">{t('inv.newAmount')}</option>{investors.map((i) => <option key={i._id} value={i._id}>{i.fullName}</option>)}</select></Field>
          <Field label={t('inv.amount')}><input type="number" min="0" step="any" inputMode="decimal" className="input" value={amount} onChange={(e) => { setAmount(e.target.value); setWho(''); }} /></Field>
          <Field label={t('ic.rate')}><input type="number" min="0" max="100" step="any" inputMode="decimal" className="input" value={rate} onChange={(e) => setRate(e.target.value)} /></Field>
          <Field label={t('sav.calcYears')}><input type="number" min="1" max="30" step="1" inputMode="numeric" className="input" value={years} onChange={(e) => setYears(e.target.value)} /></Field>
        </div>
        <dl className="mt-4 grid grid-cols-2 gap-2 lg:grid-cols-3">
          {[[mine, end.mine, 'text-green-700'], [theirs, end.investor, 'text-amber-700'], [t('ic.profit'), end.profit, 'text-brand-900']].map(([k, v, color]) => (
            <div key={k} className="rounded-xl bg-brand-50/70 p-3"><dt className="text-xs text-gray-500">{k}</dt><dd className={`mt-0.5 break-words text-lg font-bold ${color}`}>{fmtMoney(v, lang)}</dd></div>
          ))}
        </dl>
      </div>
      <div className="max-h-80 overflow-auto">
        <table className="w-full text-sm">
          <thead className="sticky top-0 border-y border-gray-100 bg-brand-50"><tr><th className="th">{t('sav.calcYears')}</th><th className="th text-right">{mine}</th><th className="th text-right">{theirs}</th></tr></thead>
          <tbody className="divide-y divide-gray-100">
            {rows.map((r) => <tr key={r.n}><td className="td">{r.n}</td><td className={`${cell} font-semibold`}>{fmtMoney(r.mine, lang)}</td><td className={cell}>{fmtMoney(r.investor, lang)}</td></tr>)}
          </tbody>
        </table>
      </div>
      <p className="px-4 py-3 text-xs text-gray-500 sm:px-6">{t('sav.calcNote')}</p>
    </section>
  );
}

export default function Investors() {
  const { t, lang } = useLang();
  const { data, error, reload } = useFetch('/member/investors');
  const [adding, setAdding] = useState(false);
  if (error) return <ErrorState onRetry={reload} />;
  if (!data) return <PageLoader />;
  const e = data.earnings;
  return (
    <div className="space-y-5">
      <p className="rounded-xl bg-brand-50 px-4 py-3 text-sm text-brand-800">{fill(t('inv.rule'), { own: e.ownShare, comp: Math.round((100 - e.ownShare) * 100) / 100, bridge: e.bridgeShare })}</p>
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label={t('inv.invested')} value={fmtMoney(e.invested, lang)} />
        <Stat label={`${t('inv.earnOwn')} (${e.ownShare}%)`} value={fmtMoney(e.own, lang)} />
        <Stat label={`${t('inv.earnBridge')} (${e.bridgeShare}%)`} value={fmtMoney(e.bridge, lang)} />
        <Stat label={t('mem.earnTotal')} value={fmtMoney(e.total, lang)} />
      </dl>
      <section className="card overflow-hidden">
        <div className="flex items-center justify-between gap-3 p-4 sm:px-6">
          <h2 className="flex items-center gap-2 font-semibold text-brand-900"><Banknote className="h-5 w-5 text-brand-600" />{t('mem.navInvestors')}</h2>
          <button className="btn btn-primary btn-sm" onClick={() => setAdding(true)}><Plus className="h-4 w-4" />{t('inv.add')}</button>
        </div>
        {!data.items.length ? <EmptyState icon={Banknote} title={t('inv.empty')} /> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-y border-gray-100 bg-brand-50/60"><tr>
                <th className="th">{t('inv.investor')}</th><th className="th hidden sm:table-cell">{t('inv.broughtBy')}</th><th className="th text-right">{t('inv.amount')}</th><th className="th hidden text-right sm:table-cell">{t('inv.profit')}</th><th className="th">{t('common.status')}</th>
              </tr></thead>
              <tbody className="divide-y divide-gray-100">
                {data.items.map((i) => (
                  <tr key={i._id}>
                    <td className="td"><p className="font-medium text-gray-900">{i.fullName}</p><p className="text-xs text-gray-500">{i.phone} · {fmtDate(i.investedAt, lang)}</p></td>
                    <td className="td hidden sm:table-cell">{i.own ? <Badge color="green">{t('mem.mine')}</Badge> : <span className="text-xs text-gray-600">{i.broughtBy?.fullName}</span>}</td>
                    <td className="td text-right">{fmtMoney(i.amount, lang)}</td><td className="td hidden text-right sm:table-cell">{fmtMoney(i.profit, lang)}</td>
                    <td className="td"><Badge color={INV_COLOR[i.status]}>{t(`inv.st_${i.status}`)}</Badge></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
      <ProfitCalculator investors={data.items} />
      <AddInvestor open={adding} onClose={() => setAdding(false)} onSaved={reload} />
    </div>
  );
}
