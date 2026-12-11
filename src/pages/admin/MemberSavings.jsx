import { useState } from 'react';
import { Eye, Percent, PiggyBank, Wallet } from 'lucide-react';
import { useLang } from '../../context/LangContext';
import { useFetch } from '../../hooks/useApi';
import { Avatar, EmptyState, ErrorState, Modal, PageLoader } from '../../components/ui';
import { fill, fmtDate, fmtMoney } from '../../utils/format';

const KINDS = ['money', 'land', 'food', 'other'];

function Records({ member, onClose }) {
  const { t, lang } = useLang();
  const list = useFetch(member ? `/admin/member-savings/${member._id}` : null);
  return (
    <Modal open={!!member} onClose={onClose} title={`${t('ms.records')} — ${member?.fullName || ''}`}>
      {!list.data ? <PageLoader /> : !list.data.items.length ? <EmptyState icon={PiggyBank} title={t('sav.empty')} /> : (
        <ul className="divide-y divide-gray-100">
          {list.data.items.map((r) => (
            <li key={r._id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
              <div className="min-w-0"><p className="truncate font-medium text-gray-900">{r.title}</p><p className="truncate text-xs text-gray-500">{t(`sav.${r.kind}`)} · {fmtDate(r.date, lang)}{r.note ? ` · ${r.note}` : ''}</p></div>
              <p className="shrink-0 font-semibold text-brand-900">{r.amount ? fmtMoney(r.amount, lang) : '—'}</p>
            </li>
          ))}
        </ul>
      )}
    </Modal>
  );
}

export default function MemberSavings() {
  const { t, lang } = useLang();
  const { data, error, reload } = useFetch('/admin/member-savings');
  const [view, setView] = useState(null);
  if (error) return <ErrorState onRetry={reload} />;
  if (!data) return <PageLoader />;
  const tot = data.totals;
  const card = (Icon, label, value, sub) => (
    <div className="card flex min-w-0 items-start gap-3 p-3 sm:p-5"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-100 text-brand-700"><Icon className="h-5 w-5" /></span>
      <div className="min-w-0"><p className="truncate text-lg font-bold text-brand-900 sm:text-2xl">{value}</p><p className="text-xs text-gray-600 sm:text-sm">{label}</p>{sub && <p className="mt-0.5 text-[11px] text-gray-400">{sub}</p>}</div></div>
  );
  return (
    <div className="space-y-5">
      <p className="rounded-xl bg-brand-50 px-4 py-3 text-sm text-brand-800">{fill(t('ms.hint'), { rate: data.rate, m: data.memberShare, c: Math.round((100 - data.memberShare) * 100) / 100 })}</p>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {card(PiggyBank, t('ms.totalMoney'), fmtMoney(tot.money, lang), `${t('sav.land')} ${fmtMoney(tot.land, lang)} · ${t('sav.food')} ${fmtMoney(tot.food, lang)}`)}
        {card(Percent, `${t('ms.interest')} (${data.rate}%)`, fmtMoney(tot.interest, lang))}
        {card(Wallet, `${t('ms.toMembers')} (${data.memberShare}%)`, fmtMoney(tot.member, lang))}
        {card(Wallet, `${t('ms.toCompany')} (${Math.round((100 - data.memberShare) * 100) / 100}%)`, fmtMoney(tot.company, lang))}
      </div>
      <section className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-sm">
            <thead className="border-b border-gray-100 bg-brand-50/60"><tr>
              <th className="th">{t('common.name')}</th>{KINDS.map((k) => <th key={k} className="th text-right">{t(`sav.${k}`)}</th>)}
              <th className="th text-right">{t('ms.interest')}</th><th className="th text-right">{t('ms.toMembers')}</th><th className="th text-right">{t('ms.toCompany')}</th><th className="th text-right">{t('common.actions')}</th>
            </tr></thead>
            <tbody className="divide-y divide-gray-100">
              {data.items.map((m) => (
                <tr key={m._id}>
                  <td className="td"><div className="flex items-center gap-3"><Avatar src={m.photo} name={m.fullName} /><div><p className="font-medium text-gray-900">{m.fullName}</p><p className="font-mono text-xs text-brand-700">{m.memberCode}</p></div></div></td>
                  {KINDS.map((k) => <td key={k} className="td whitespace-nowrap text-right">{fmtMoney(m[k], lang)}</td>)}
                  <td className="td whitespace-nowrap text-right font-semibold">{fmtMoney(m.interest, lang)}</td>
                  <td className="td whitespace-nowrap text-right">{fmtMoney(m.member, lang)}</td><td className="td whitespace-nowrap text-right">{fmtMoney(m.company, lang)}</td>
                  <td className="td text-right"><button onClick={() => setView(m)} aria-label={t('common.view')} title={t('common.view')} className="rounded-lg p-2 text-brand-700 hover:bg-brand-50"><Eye className="h-4 w-4" /></button></td>
                </tr>
              ))}
            </tbody>
            <tfoot className="border-t-2 border-brand-100 bg-brand-50/60 font-bold text-brand-900"><tr>
              <td className="td">{t('bonus.colTotal')}</td>{KINDS.map((k) => <td key={k} className="td text-right">{fmtMoney(tot[k], lang)}</td>)}
              <td className="td text-right">{fmtMoney(tot.interest, lang)}</td><td className="td text-right">{fmtMoney(tot.member, lang)}</td><td className="td text-right">{fmtMoney(tot.company, lang)}</td><td className="td" />
            </tr></tfoot>
          </table>
        </div>
      </section>
      <p className="text-xs text-gray-500">{t('ms.note')}</p>
      <Records member={view} onClose={() => setView(null)} />
    </div>
  );
}
