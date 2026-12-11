import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Apple, Calculator, Landmark, Mountain, PiggyBank, Pencil, Plus, Shapes, Trash2 } from 'lucide-react';
import { byYear, grow } from '../../utils/interest';
import { useLang } from '../../context/LangContext';
import { useToast } from '../../context/ToastContext';
import { useFetch } from '../../hooks/useApi';
import api, { errMsg } from '../../services/api';
import { ConfirmDialog, EmptyState, ErrorState, Field, Modal, PageLoader, Spinner } from '../../components/ui';
import { applyServerErrors, fmtDate, fmtMoney, toInputDate } from '../../utils/format';

const KINDS = { money: PiggyBank, land: Mountain, food: Apple, other: Shapes };

function RecordForm({ record, onClose, onSaved }) {
  const { t } = useLang();
  const toast = useToast();
  const isNew = record && !record._id;
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm({
    values: record ? { kind: record.kind || 'money', title: record.title || '', amount: record.amount ?? 0, date: toInputDate(record.date || new Date()), note: record.note || '' } : undefined,
  });
  const E = (k) => errors[k]?.message;
  const submit = async (v) => {
    try {
      const body = { ...v, amount: Number(v.amount) || 0 };
      if (isNew) await api.post('/member/records', body); else await api.put(`/member/records/${record._id}`, body);
      toast.success(t('common.saved')); onSaved();
    } catch (e) { if (!applyServerErrors(e, setError, t)) toast.error(errMsg(e, t('common.errorGeneric'))); }
  };
  return (
    <Modal open={!!record} onClose={onClose} title={isNew ? t('sav.add') : t('sav.edit')}
      footer={<><button className="btn btn-outline" onClick={onClose}>{t('common.cancel')}</button><button form="rec-form" className="btn btn-primary" disabled={isSubmitting}>{isSubmitting && <Spinner className="h-4 w-4" />}{isSubmitting ? t('common.saving') : t('common.save')}</button></>}>
      {record && (
        <form id="rec-form" onSubmit={handleSubmit(submit)} noValidate className="space-y-4">
          <Field label={t('sav.kind')}><select className="input" {...register('kind')}>{Object.keys(KINDS).map((k) => <option key={k} value={k}>{t(`sav.${k}`)}</option>)}</select></Field>
          <Field label={t('sav.title')} error={E('title')}><input className={`input ${E('title') ? 'input-error' : ''}`} {...register('title', { required: t('validation.required') })} /></Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t('sav.amount')} error={E('amount')} hint={t('sav.amountHint')}><input type="number" min="0" step="any" inputMode="decimal" className="input" {...register('amount', { min: { value: 0, message: t('validation.required') } })} /></Field>
            <Field label={t('sav.date')}><input type="date" className="input" {...register('date')} /></Field>
          </div>
          <Field label={t('sav.note')} optional><textarea rows={3} maxLength={500} className="input" {...register('note')} /></Field>
        </form>
      )}
    </Modal>
  );
}

const r2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

// Interest calculator: starting amount plus regular deposits, with a monthly or yearly breakdown.
function InterestCalculator({ money, rate0, memberShare }) {
  const { t, lang } = useLang();
  const [f, setF] = useState({ initial: money || '', rate: rate0 ?? 1.5, basis: 'year', every: 'year', years: 1, months: 0, deposit: '', depositEvery: 'month' });
  const [view, setView] = useState('month');
  const num = (v) => Math.max(Number(v) || 0, 0);
  const R = num(f.rate) / 100;
  const monthlyRate = f.basis === 'month' ? R : R / 12;
  const capEvery = { month: 1, year: 12, simple: 0 }[f.every];
  const length = Math.min(Math.floor(num(f.years)) * 12 + Math.floor(num(f.months)), 180); // 15 years at most
  const initial = num(f.initial);
  const rows = grow({ initial, monthlyRate, capEvery, deposit: num(f.deposit), depositEvery: f.depositEvery === 'month' ? 1 : 12, months: length });
  const end = rows[rows.length - 1] || { balance: initial, accrued: 0, deposits: 0 };
  const effective = r2((capEvery === 1 ? (1 + monthlyRate) ** 12 - 1 : monthlyRate * 12) * 100);
  const mine = r2((end.accrued * memberShare) / 100);

  const bind = (k) => ({ className: 'input', value: f[k], onChange: (e) => setF((v) => ({ ...v, [k]: e.target.value })) });
  const number = (k, label, props) => <Field label={label}><input type="number" min="0" step="any" inputMode="decimal" {...bind(k)} {...props} /></Field>;
  const choose = (k, label, options) => <Field label={label}><select {...bind(k)}>{options.map(([v, l]) => <option key={v} value={v}>{t(`sav.${l}`)}</option>)}</select></Field>;
  const stat = (label, value, color = 'text-brand-900') => <div key={label} className="rounded-xl bg-brand-50/70 p-3"><dt className="text-xs text-gray-500">{label}</dt><dd className={`mt-0.5 break-words text-lg font-bold ${color}`}>{value}</dd></div>;
  const cell = 'td whitespace-nowrap text-right';

  return (
    <section className="card p-4 sm:p-6">
      <h2 className="flex items-center gap-2 font-semibold text-brand-900"><Calculator className="h-5 w-5 text-brand-600" />{t('sav.calcTitle')}</h2>
      <div className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {number('initial', t('sav.initial'))}
        {number('rate', t('sav.calcRate'), { max: 100 })}
        {choose('basis', t('sav.calcBasis'), [['year', 'perYear'], ['month', 'perMonth']])}
        {choose('every', t('sav.frequency'), [['month', 'freqMonthly'], ['year', 'freqYearly'], ['simple', 'calcSimple']])}
        {number('years', t('sav.calcYears'), { max: 15, step: 1 })}
        {number('months', t('sav.months'), { max: 11, step: 1 })}
        {number('deposit', t('sav.deposit'))}
        {choose('depositEvery', t('sav.depositEvery'), [['month', 'perMonth'], ['year', 'perYear']])}
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-2 lg:grid-cols-4">
        {stat(t('sav.futureValue'), fmtMoney(end.balance, lang), 'text-green-700')}
        {stat(t('sav.totalInterest'), fmtMoney(end.accrued, lang), 'text-amber-700')}
        {stat(t('sav.initial'), fmtMoney(initial, lang))}
        {stat(t('sav.addedDeposits'), fmtMoney(end.deposits, lang))}
        {stat(t('sav.effective'), `${effective}%`)}
        {stat(`${t('ms.youGet')} (${memberShare}%)`, fmtMoney(mine, lang))}
        {stat(`${t('ms.company')} (${r2(100 - memberShare)}%)`, fmtMoney(r2(end.accrued - mine), lang))}
      </dl>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-semibold text-brand-900">{t(view === 'month' ? 'sav.monthlyTable' : 'sav.yearlyTable')}</h3>
        <div className="flex gap-1 rounded-xl bg-brand-50 p-1">
          {[['month', 'freqMonthly'], ['year', 'freqYearly']].map(([k, l]) => <button key={k} type="button" onClick={() => setView(k)} aria-pressed={view === k} className={`min-h-9 rounded-lg px-3 text-sm font-semibold ${view === k ? 'bg-brand-900 text-white' : 'text-brand-900'}`}>{t(`sav.${l}`)}</button>)}
        </div>
      </div>
      <div className="mt-2 max-h-96 overflow-auto rounded-xl border border-gray-100">
        <table className="w-full min-w-[640px] text-sm">
          <thead className="sticky top-0 z-10 border-b border-gray-100 bg-brand-50"><tr>
            <th className="th">{t(view === 'month' ? 'sav.month' : 'sav.calcYears')}</th>
            {['colDeposit', 'colInterest', 'colDeposits', 'colAccrued', 'colBalance'].map((k) => <th key={k} className="th text-right">{t(`sav.${k}`)}</th>)}
          </tr></thead>
          <tbody className="divide-y divide-gray-100">
            <tr><td className="td">0</td><td className={cell}>—</td><td className={cell}>—</td><td className={cell}>{fmtMoney(0, lang)}</td><td className={cell}>{fmtMoney(0, lang)}</td><td className={`${cell} font-semibold`}>{fmtMoney(initial, lang)}</td></tr>
            {(view === 'month' ? rows : byYear(rows)).map((r) => (
              <tr key={r.n}><td className="td">{r.n}</td><td className={cell}>{fmtMoney(r.deposit, lang)}</td><td className={cell}>{fmtMoney(r.interest, lang)}</td><td className={cell}>{fmtMoney(r.deposits, lang)}</td><td className={`${cell} text-amber-700`}>{fmtMoney(r.accrued, lang)}</td><td className={`${cell} font-semibold`}>{fmtMoney(r.balance, lang)}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-xs text-gray-500">{t('sav.calcNote')}</p>
    </section>
  );
}

export default function Savings() {
  const { t, lang } = useLang();
  const toast = useToast();
  const { data, error, reload } = useFetch('/member/records');
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);
  const del = async () => {
    setBusy(true);
    try { await api.delete(`/member/records/${deleting._id}`); toast.success(t('common.deleted')); setDeleting(null); reload(); }
    catch (e) { toast.error(errMsg(e, t('common.errorGeneric'))); } finally { setBusy(false); }
  };
  if (error) return <ErrorState onRetry={reload} />;
  if (!data) return <PageLoader />;
  return (
    <div className="space-y-5">
      <p className="rounded-xl bg-brand-50 px-4 py-3 text-sm text-brand-800">{t('sav.note2')}</p>
      {data.interest && (
        <div className="card p-4 sm:p-5">
          <p className="text-sm font-semibold text-brand-900">{t('ms.yours')} ({data.interest.rate}%)</p>
          <dl className="mt-2 grid grid-cols-3 gap-2 text-center">
            {[[t('ms.interest'), data.interest.interest], [`${t('ms.youGet')} (${data.interest.memberShare}%)`, data.interest.member], [`${t('ms.company')} (${Math.round((100 - data.interest.memberShare) * 100) / 100}%)`, data.interest.company]].map(([k, v]) => <div key={k} className="rounded-xl bg-brand-50/70 p-2"><dt className="text-[11px] text-gray-500">{k}</dt><dd className="font-bold text-brand-900">{fmtMoney(v, lang)}</dd></div>)}
          </dl>
        </div>
      )}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Object.entries(KINDS).map(([k, Icon]) => (
          <div key={k} className="card flex items-start gap-2 p-3 sm:gap-3 sm:p-4">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-100 text-brand-700"><Icon className="h-5 w-5" /></span>
            <div className="min-w-0"><p className="text-base font-bold leading-tight text-brand-900 sm:text-lg">{fmtMoney(data.totals[k] || 0, lang)}</p><p className="text-xs text-gray-600">{t(`sav.${k}`)}</p></div>
          </div>
        ))}
      </div>
      {data.interest && <InterestCalculator money={data.totals.money || 0} rate0={data.interest.rate} memberShare={data.interest.memberShare} />}
      <section className="card overflow-hidden">
        <div className="flex items-center justify-between gap-3 p-4 sm:px-6">
          <h2 className="flex items-center gap-2 font-semibold text-brand-900"><Landmark className="h-5 w-5 text-brand-600" />{t('mem.navSavings')}</h2>
          <button className="btn btn-primary btn-sm" onClick={() => setEditing({})}><Plus className="h-4 w-4" />{t('sav.add')}</button>
        </div>
        {!data.items.length ? <EmptyState icon={PiggyBank} title={t('sav.empty')} /> : (
          <ul className="divide-y divide-gray-100">
            {data.items.map((r) => { const Icon = KINDS[r.kind] || Shapes; return (
              <li key={r._id} className="flex items-center gap-3 px-4 py-3 sm:px-6">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700"><Icon className="h-4 w-4" /></span>
                <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium text-gray-900">{r.title}</p><p className="truncate text-xs text-gray-500">{t(`sav.${r.kind}`)} · {fmtDate(r.date, lang)}{r.note ? ` · ${r.note}` : ''}</p></div>
                <p className="shrink-0 text-sm font-semibold text-brand-900">{r.amount ? fmtMoney(r.amount, lang) : '—'}</p>
                <div className="flex shrink-0 gap-1">
                  <button onClick={() => setEditing(r)} aria-label={t('common.edit')} className="rounded-lg p-2 text-gray-500 hover:bg-brand-50"><Pencil className="h-4 w-4" /></button>
                  <button onClick={() => setDeleting(r)} aria-label={t('common.delete')} className="rounded-lg p-2 text-red-500 hover:bg-red-50"><Trash2 className="h-4 w-4" /></button>
                </div>
              </li>
            ); })}
          </ul>
        )}
      </section>
      <RecordForm record={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); reload(); }} />
      <ConfirmDialog open={!!deleting} onClose={() => setDeleting(null)} onConfirm={del} busy={busy} message={<b>{deleting?.title}</b>} />
    </div>
  );
}
