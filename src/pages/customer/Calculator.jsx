import { useState } from 'react';
import { useLang } from '../../context/LangContext';
import { Field } from '../../components/ui';
import { byYear, grow } from '../../utils/interest';
import { fmtMoney } from '../../utils/format';

const r2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;
const MY_SHARE = 70; // the investor's part of the profit; only this part is shown here

export default function Calculator() {
  const { t, lang } = useLang();
  const [amount, setAmount] = useState('');
  const [rate, setRate] = useState(1.5);
  const [years, setYears] = useState(1);
  const money = Math.max(Number(amount) || 0, 0);
  const n = Math.min(Math.max(Math.floor(Number(years) || 0), 0), 30);
  const mine = (v) => r2((v * MY_SHARE) / 100);
  // Profit compounded yearly.
  const all = byYear(grow({ initial: money, monthlyRate: Math.max(Number(rate) || 0, 0) / 1200, capEvery: 12, deposit: 0, depositEvery: 1, months: n * 12 }));
  const rows = all.map((r, i) => ({ n: r.n, total: mine(r.accrued), thisYear: r2(mine(r.accrued) - (i ? mine(all[i - 1].accrued) : 0)) }));
  const profit = rows.length ? rows[rows.length - 1].total : 0;
  const cell = 'td whitespace-nowrap text-right';

  return (
    <div className="space-y-5">
      <section className="card p-4 sm:p-6">
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label={t('cust.amount')}><input type="number" min="0" step="any" inputMode="decimal" className="input" value={amount} onChange={(e) => setAmount(e.target.value)} /></Field>
          <Field label={t('cust.rate')}><input type="number" min="0" max="100" step="any" inputMode="decimal" className="input" value={rate} onChange={(e) => setRate(e.target.value)} /></Field>
          <Field label={t('sav.calcYears')}><input type="number" min="1" max="30" step="1" inputMode="numeric" className="input" value={years} onChange={(e) => setYears(e.target.value)} /></Field>
        </div>
        <dl className="mt-4 grid grid-cols-2 gap-2">
          <div className="rounded-xl bg-brand-50/70 p-3"><dt className="text-xs text-gray-500">{t('cust.myProfit')}</dt><dd className="mt-0.5 break-words text-lg font-bold text-green-700">{fmtMoney(profit, lang)}</dd></div>
          <div className="rounded-xl bg-brand-50/70 p-3"><dt className="text-xs text-gray-500">{t('cust.withProfit')}</dt><dd className="mt-0.5 break-words text-lg font-bold text-brand-900">{fmtMoney(r2(money + profit), lang)}</dd></div>
        </dl>
      </section>
      <section className="card overflow-hidden">
        <div className="max-h-96 overflow-auto">
          <table className="w-full text-sm">
            <thead className="sticky top-0 border-b border-gray-100 bg-brand-50"><tr><th className="th">{t('sav.calcYears')}</th><th className="th text-right">{t('cust.yearProfit')}</th><th className="th text-right">{t('cust.totalProfit')}</th></tr></thead>
            <tbody className="divide-y divide-gray-100">
              {rows.map((r) => <tr key={r.n}><td className="td">{r.n}</td><td className={cell}>{fmtMoney(r.thisYear, lang)}</td><td className={`${cell} font-semibold`}>{fmtMoney(r.total, lang)}</td></tr>)}
            </tbody>
          </table>
        </div>
        <p className="px-4 py-3 text-xs text-gray-500">{t('sav.calcNote')}</p>
      </section>
    </div>
  );
}
