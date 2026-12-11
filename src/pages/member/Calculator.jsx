import { useState } from 'react';
import { useLang } from '../../context/LangContext';
import { useFetch } from '../../hooks/useApi';
import { ErrorState, Field, PageLoader } from '../../components/ui';
import { byYear, grow } from '../../utils/interest';
import { fmtMoney } from '../../utils/format';

const r2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;
const SHARES = { investor: 70, company: 19, rep: 11 };
// The company takes what is left after the other two, so the three parts always add up exactly.
const split = (amount) => {
  const investor = r2((amount * SHARES.investor) / 100), rep = r2((amount * SHARES.rep) / 100);
  return { investor, company: r2(amount - investor - rep), rep };
};

function Form({ savings, rate0 }) {
  const { t, lang } = useLang();
  const [amount, setAmount] = useState(savings || '');
  const [rate, setRate] = useState(rate0);
  const [years, setYears] = useState(5);
  const money = Math.max(Number(amount) || 0, 0);
  const n = Math.min(Math.max(Math.floor(Number(years) || 0), 0), 30);
  // Profit compounded yearly.
  const rows = byYear(grow({ initial: money, monthlyRate: Math.max(Number(rate) || 0, 0) / 1200, capEvery: 12, deposit: 0, depositEvery: 1, months: n * 12 }));
  const end = rows[rows.length - 1] || { accrued: 0, balance: money };
  const ofMoney = split(money), ofProfit = split(end.accrued);
  const cell = 'td whitespace-nowrap text-right';
  const head = (k) => `${t(`ic.${k}`)} (${SHARES[k]}%)`;

  return (
    <div className="space-y-5">
      <section className="card p-4 sm:p-6">
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label={t('ic.amount')} hint={`${t('ic.fromSavings')}: ${fmtMoney(savings, lang)}`}><input type="number" min="0" step="any" inputMode="decimal" className="input" value={amount} onChange={(e) => setAmount(e.target.value)} /></Field>
          <Field label={t('ic.rate')}><input type="number" min="0" max="100" step="any" inputMode="decimal" className="input" value={rate} onChange={(e) => setRate(e.target.value)} /></Field>
          <Field label={`${t('sav.calcYears')}: ${n}`}>
            <input type="number" min="1" max="30" step="1" inputMode="numeric" className="input" value={years} onChange={(e) => setYears(e.target.value)} />
            <input type="range" min="1" max="30" aria-label={t('sav.calcYears')} className="mt-2 w-full accent-brand-600" value={n || 1} onChange={(e) => setYears(e.target.value)} />
          </Field>
        </div>
        <dl className="mt-4 grid grid-cols-2 gap-2">
          <div className="rounded-xl bg-brand-50/70 p-3"><dt className="text-xs text-gray-500">{t('ic.profit')}</dt><dd className="mt-0.5 text-lg font-bold text-amber-700">{fmtMoney(end.accrued, lang)}</dd></div>
          <div className="rounded-xl bg-brand-50/70 p-3"><dt className="text-xs text-gray-500">{t('ic.final')}</dt><dd className="mt-0.5 text-lg font-bold text-green-700">{fmtMoney(end.balance, lang)}</dd></div>
        </dl>
      </section>

      <section className="card overflow-hidden">
        <h2 className="p-4 font-semibold text-brand-900 sm:px-6">{t('ic.division')}</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-y border-gray-100 bg-brand-50/60"><tr><th className="th">{t('ic.share')}</th><th className="th text-right">{t('ic.ofMoney')}</th><th className="th text-right">{t('ic.ofProfit')}</th></tr></thead>
            <tbody className="divide-y divide-gray-100">
              {Object.keys(SHARES).map((k) => <tr key={k}><td className="td font-medium text-gray-900">{head(k)}</td><td className={cell}>{fmtMoney(ofMoney[k], lang)}</td><td className={`${cell} font-semibold`}>{fmtMoney(ofProfit[k], lang)}</td></tr>)}
            </tbody>
            <tfoot className="border-t-2 border-brand-100 bg-brand-50/60 font-bold text-brand-900"><tr><td className="td">{t('bonus.colTotal')}</td><td className={cell}>{fmtMoney(money, lang)}</td><td className={cell}>{fmtMoney(end.accrued, lang)}</td></tr></tfoot>
          </table>
        </div>
      </section>

      <section className="card overflow-hidden">
        <h2 className="p-4 font-semibold text-brand-900 sm:px-6">{t('ic.yearly')}</h2>
        <div className="max-h-96 overflow-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="sticky top-0 border-y border-gray-100 bg-brand-50"><tr><th className="th">{t('sav.calcYears')}</th><th className="th text-right">{t('ic.final')}</th><th className="th text-right">{t('ic.profit')}</th>{Object.keys(SHARES).map((k) => <th key={k} className="th text-right">{head(k)}</th>)}</tr></thead>
            <tbody className="divide-y divide-gray-100">
              {rows.map((r) => {
                const s = split(r.accrued);
                return <tr key={r.n}><td className="td">{r.n}</td><td className={cell}>{fmtMoney(r.balance, lang)}</td><td className={cell}>{fmtMoney(r.accrued, lang)}</td>{Object.keys(SHARES).map((k) => <td key={k} className={cell}>{fmtMoney(s[k], lang)}</td>)}</tr>;
              })}
            </tbody>
          </table>
        </div>
        <p className="px-4 py-3 text-xs text-gray-500 sm:px-6">{t('sav.calcNote')}</p>
      </section>
    </div>
  );
}

export default function Calculator() {
  const { data, error, reload } = useFetch('/member/records');
  if (error) return <ErrorState onRetry={reload} />;
  if (!data) return <PageLoader />;
  return <Form savings={data.totals.money || 0} rate0={data.interest.rate} />;
}
