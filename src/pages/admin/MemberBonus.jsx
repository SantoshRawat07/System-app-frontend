import { useState } from 'react';
import { Coins, Landmark, PieChart, Save, Users } from 'lucide-react';
import { useLang } from '../../context/LangContext';
import { useToast } from '../../context/ToastContext';
import { useFetch } from '../../hooks/useApi';
import api, { errMsg } from '../../services/api';
import { Avatar, ErrorState, PageLoader, Spinner } from '../../components/ui';
import { fill, fmtMoney } from '../../utils/format';

export default function MemberBonus() {
  const { t, lang } = useLang();
  const toast = useToast();
  const { data, error, reload } = useFetch('/admin/profit-distribution');
  const settings = useFetch('/admin/bonus/settings');
  const [pct, setPct] = useState(null);
  const [busy, setBusy] = useState(false);
  if (error) return <ErrorState onRetry={reload} />;
  if (!data || !settings.data) return <PageLoader />;
  const cur = pct ?? data.settings.shareholderPart;
  const save = async () => {
    const n = Number(cur);
    if (Number.isNaN(n) || n < 0 || n > 100) { toast.error(t('mb.pctError')); return; }
    setBusy(true);
    try { await api.put('/admin/bonus/settings', { ...settings.data.settings, profitShareholderPart: n }); toast.success(t('common.saved')); setPct(null); reload(); settings.reload(); }
    catch (e) { toast.error(errMsg(e, t('common.errorGeneric'))); } finally { setBusy(false); }
  };
  const card = (icon, label, value, sub) => { const Icon = icon; return (
    <div className="card flex min-w-0 items-start gap-3 p-3 sm:p-5"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-100 text-brand-700"><Icon className="h-5 w-5" /></span>
      <div className="min-w-0"><p className="truncate text-lg font-bold text-brand-900 sm:text-2xl">{value}</p><p className="text-xs text-gray-600 sm:text-sm">{label}</p>{sub && <p className="mt-0.5 text-[11px] leading-snug text-gray-400">{sub}</p>}</div></div>
  ); };
  return (
    <div className="space-y-5">
      <p className="rounded-xl bg-brand-50 px-4 py-3 text-sm text-brand-800">{t('mb.hint')}</p>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
        {card(Coins, t('bonus.companyProfit'), fmtMoney(data.profit, lang))}
        {card(Landmark, t('mb.part1'), fmtMoney(data.part1, lang), `${data.settings.shareholderPart}% — ${t('mb.part1Sub')}`)}
        {card(Users, t('mb.part2'), fmtMoney(data.part2, lang), `${data.settings.membersPart}% — ${t('mb.part2Sub')}`)}
      </div>

      <section className="card flex flex-wrap items-end gap-3 p-4 sm:p-5">
        <div className="min-w-[10rem] flex-1">
          <label htmlFor="mb-pct" className="label">{t('mb.shareholderPct')}</label>
          <input id="mb-pct" type="number" min="0" max="100" step="any" value={cur} onChange={(e) => setPct(e.target.value)} className="input" />
        </div>
        <p className="pb-2 text-sm font-semibold text-brand-700">{t('mb.membersPct')}: {Math.round((100 - Number(cur || 0)) * 100) / 100}%</p>
        <button className="btn btn-primary" onClick={save} disabled={busy || pct === null}>{busy ? <Spinner className="h-4 w-4" /> : <Save className="h-4 w-4" />}{t('common.save')}</button>
      </section>

      <section className="card overflow-hidden">
        <h2 className="flex items-center gap-2 p-4 font-semibold text-brand-900 sm:px-6"><PieChart className="h-5 w-5 text-brand-600" />{t('mb.table')}</h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-sm">
            <thead className="border-y border-gray-100 bg-brand-50/60"><tr>
              <th className="th">{t('common.name')}</th><th className="th text-right">{t('mb.shares')}</th><th className="th text-right">{t('mb.shareAmount')}</th>
              <th className="th text-right">{t('mb.earned')}</th><th className="th text-right">{t('mb.perfAmount')}</th><th className="th text-right">{t('mb.total')}</th>
            </tr></thead>
            <tbody className="divide-y divide-gray-100">
              {data.items.map((m) => (
                <tr key={m._id}>
                  <td className="td"><div className="flex items-center gap-3"><Avatar src={m.photo} name={m.fullName} /><div><p className="font-medium text-gray-900">{m.fullName}</p><p className="font-mono text-xs text-brand-700">{m.memberCode}</p></div></div></td>
                  <td className="td whitespace-nowrap text-right">{m.shareKitta.toLocaleString('en-IN')} <span className="text-xs text-gray-500">({m.percent}%)</span></td>
                  <td className="td whitespace-nowrap text-right">{fmtMoney(m.shareAmount, lang)}</td>
                  <td className="td whitespace-nowrap text-right">{fmtMoney(m.earned, lang)} <span className="text-xs text-gray-500">({m.earnPercent}%)</span></td>
                  <td className="td whitespace-nowrap text-right">{fmtMoney(m.perfAmount, lang)}</td>
                  <td className="td whitespace-nowrap text-right font-semibold text-brand-900">{fmtMoney(m.total, lang)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot className="border-t-2 border-brand-100 bg-brand-50/60 font-bold text-brand-900"><tr>
              <td className="td">{t('bonus.colTotal')}</td><td className="td text-right">{data.allocated.toLocaleString('en-IN')}</td><td className="td text-right">{fmtMoney(data.totals.shareAmount, lang)}</td>
              <td className="td text-right">{fmtMoney(data.totals.earned, lang)}</td><td className="td text-right">{fmtMoney(data.totals.perfAmount, lang)}</td><td className="td text-right">{fmtMoney(data.totals.total, lang)}</td>
            </tr></tfoot>
          </table>
        </div>
        {data.totals.earned === 0 && data.part2 > 0 && <p className="px-4 pb-4 text-xs text-amber-700 sm:px-6">{fill(t('mb.noEarn'), { amount: fmtMoney(data.part2, lang) })}</p>}
      </section>
      <p className="text-xs text-gray-500">{t('mb.note')}</p>
    </div>
  );
}
