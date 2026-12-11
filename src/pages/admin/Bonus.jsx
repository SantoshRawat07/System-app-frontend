import { useState } from 'react';
import { CheckCircle2, Coins, Hourglass, Percent, Settings2, Wallet, XCircle } from 'lucide-react';
import { useLang } from '../../context/LangContext';
import { useToast } from '../../context/ToastContext';
import { useFetch } from '../../hooks/useApi';
import api, { errMsg } from '../../services/api';
import { Badge, EmptyState, ErrorState, Field, Modal, PageLoader, Pagination, Spinner } from '../../components/ui';
import { fill, fmtDate, fmtDateTime, fmtMoney } from '../../utils/format';

const STATUS_COLOR = { pending: 'amber', paid: 'green', rejected: 'red' };

function SettingsCard({ onSaved }) {
  const { t } = useLang();
  const toast = useToast();
  const { data, loading, reload } = useFetch('/admin/bonus/settings');
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({});
  const [err, setErr] = useState({});
  const [busy, setBusy] = useState(false);
  if (loading && !data) return <div className="card p-5"><PageLoader /></div>;
  const s = data?.settings;
  if (!s) return null;
  const sum = Math.round((Number(form.customerShare) + Number(form.companyShare) + Number(form.memberShare)) * 100) / 100;
  const start = () => { setForm({ ...s }); setErr({}); setOpen(true); };
  const save = async () => {
    const e = {};
    for (const k of ['bonusRate', 'customerShare', 'companyShare', 'memberShare', 'repRate', 'memberOwnShare', 'savingsInterestRate', 'savingsMemberShare', 'withdrawalMonths']) if (form[k] === '' || Number.isNaN(Number(form[k])) || Number(form[k]) < 0) e[k] = t('validation.required');
    if (!e.customerShare && Math.abs(sum - 100) > 0.001) e.customerShare = t('bonus.sumError');
    if (Number(form.withdrawalMonths) < 1 || !Number.isInteger(Number(form.withdrawalMonths))) e.withdrawalMonths = t('validation.required');
    setErr(e); if (Object.keys(e).length) return;
    setBusy(true);
    try { await api.put('/admin/bonus/settings', Object.fromEntries(Object.entries(form).map(([k, v]) => [k, Number(v)]))); toast.success(t('common.saved')); setOpen(false); reload(); onSaved?.(); }
    catch (er) { const d = er.response?.data?.details; if (d) setErr(d); toast.error(errMsg(er, t('common.errorGeneric'))); } finally { setBusy(false); }
  };
  const num = (k, label) => <Field label={label} error={err[k]}><input type="number" min="0" step="0.01" inputMode="decimal" className={`input ${err[k] ? 'input-error' : ''}`} value={form[k] ?? ''} onChange={(e) => setForm((f) => ({ ...f, [k]: e.target.value }))} /></Field>;
  return (
    <section className="card p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 font-semibold text-brand-900"><Settings2 className="h-5 w-5 text-brand-600" />{t('bonus.settingsTitle')}</h2>
        <button className="btn btn-outline btn-sm" onClick={start}>{t('common.edit')}</button>
      </div>
      <dl className="mt-3 grid grid-cols-2 gap-2 text-center sm:grid-cols-4 lg:grid-cols-8">
        {[[t('bonus.rate'), `${s.bonusRate}%`], [t('bonus.customerShare'), `${s.customerShare}%`], [t('bonus.companyShare'), `${s.companyShare}%`], [t('bonus.memberShare'), `${s.memberShare}%`], [t('bonus.rep'), `${s.repRate ?? 1}%`], [t('bonus.ownShare'), `${s.memberOwnShare ?? 70}%`], [t('bonus.months'), s.withdrawalMonths]].map(([k, v]) => (
          <div key={k} className="rounded-xl bg-brand-50/60 p-2.5"><dt className="text-[11px] leading-tight text-gray-500 sm:text-xs">{k}</dt><dd className="mt-1 text-lg font-bold text-brand-900">{v}</dd></div>
        ))}
      </dl>
      <p className="mt-3 text-xs text-gray-500">{t('bonus.settingsNote')}</p>
      <Modal open={open} onClose={() => !busy && setOpen(false)} title={t('bonus.settingsTitle')}
        footer={<><button className="btn btn-outline" onClick={() => setOpen(false)} disabled={busy}>{t('common.cancel')}</button><button className="btn btn-primary" onClick={save} disabled={busy}>{busy && <Spinner className="h-4 w-4" />}{t('common.save')}</button></>}>
        <div className="grid gap-4 sm:grid-cols-2">
          {num('bonusRate', t('bonus.rate'))}{num('withdrawalMonths', t('bonus.months'))}
          {num('memberOwnShare', t('bonus.ownShare'))}{num('savingsInterestRate', t('bonus.savRate'))}{num('savingsMemberShare', t('bonus.savShare'))}{num('repRate', `${t('bonus.rep')} (%)`)}<p className="text-xs text-gray-500 sm:col-span-2">{t('bonus.repHint')}</p>
          {num('customerShare', t('bonus.customerShare'))}{num('companyShare', t('bonus.companyShare'))}{num('memberShare', t('bonus.memberShare'))}
          <p className={`flex items-end pb-2 text-sm font-semibold ${Math.abs(sum - 100) < 0.001 ? 'text-brand-700' : 'text-red-600'}`}>= {sum}%</p>
        </div>
        <p className="mt-3 text-xs text-gray-500">{t('bonus.settingsNote')}</p>
      </Modal>
    </section>
  );
}

export default function Bonus() {
  const { t, lang } = useLang();
  const toast = useToast();
  const [status, setStatus] = useState('pending');
  const [page, setPage] = useState(1);
  const stats = useFetch('/admin/bonus/stats');
  const byCust = useFetch('/admin/bonus/by-customer');
  const list = useFetch('/admin/withdrawals', { status: status || undefined, page, limit: 15 });
  const [acting, setActing] = useState(null); // { w, status }
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  const act = async () => {
    setBusy(true);
    try { await api.patch(`/admin/withdrawals/${acting.w._id}`, { status: acting.status, note: note.trim() }); toast.success(t('common.saved')); setActing(null); list.reload(); stats.reload(); }
    catch (e) { toast.error(errMsg(e, t('common.errorGeneric'))); list.reload(); } finally { setBusy(false); }
  };
  const st = stats.data?.stats;
  const o = st?.overview;
  const fromSales = st && fill(t('bonus.fromSales'), { n: st.productsSold, s: st.purchaseCount });
  const cards = st && [
    { label: t('bonus.companyProfit'), value: fmtMoney(o.companyProfit, lang), sub: `${t('bonus.earnToday')}: ${fmtMoney(o.today.companyProfit, lang)}`, icon: Coins, highlight: true },
    { label: t('bonus.cardMemberBonus'), value: fmtMoney(st.memberBonus, lang), sub: fromSales, icon: Percent },
    { label: t('bonus.cardCustomerBonus'), value: fmtMoney(o.customer, lang), sub: fromSales, icon: Coins },
    { label: t('bonus.repBonus'), value: fmtMoney(st.repBonus, lang), sub: fromSales, icon: Percent },
    { label: t('bonus.productsSold'), value: st.productsSold, sub: `${t('bonus.salesCount')}: ${st.purchaseCount}`, icon: Wallet },
  ];

  return (
    <div className="space-y-5">
      {stats.error ? <ErrorState onRetry={stats.reload} /> : !st ? <PageLoader /> : (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-5">
          {cards.map((c) => (
            <div key={c.label} className={`card flex min-w-0 items-start gap-3 p-3 sm:p-5 ${c.highlight ? 'border-amber-300' : ''}`}>
              <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${c.highlight ? 'bg-amber-100 text-amber-700' : 'bg-brand-100 text-brand-700'}`}><c.icon className="h-5 w-5" /></span>
              <div className="min-w-0"><p className="truncate text-lg font-bold text-brand-900 sm:text-2xl">{c.value}</p><p className="text-xs text-gray-600 sm:text-sm">{c.label}</p>{c.sub && <p className="mt-0.5 text-[11px] leading-snug text-gray-400">{c.sub}</p>}</div>
            </div>
          ))}
        </div>
      )}

      <section className="card overflow-hidden">
        <h2 className="flex items-center gap-2 p-4 font-semibold text-brand-900 sm:px-6"><Coins className="h-5 w-5 text-brand-600" />{t('bonus.tableTitle')}</h2>
        {byCust.error ? <ErrorState onRetry={byCust.reload} /> : !byCust.data ? <PageLoader /> : !byCust.data.items.length ? <EmptyState icon={Coins} title={t('bonus.noBonusRows')} /> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-sm">
              <thead className="border-y border-gray-100 bg-brand-50/60"><tr>
                <th className="th">{t('bonus.colCustomer')}</th><th className="th">{t('bonus.colMember')}</th>
                <th className="th text-right">{t('bonus.colSpent')}</th><th className="th text-right">{t('bonus.colBonus')}</th>
                <th className="th text-right">{t('bonus.earnCustomers')}</th><th className="th text-right">{t('bonus.colCompany')}</th><th className="th text-right">{t('bonus.memberBonusRate')}</th><th className="th text-right">{t('bonus.repBonus')}</th>
              </tr></thead>
              <tbody className="divide-y divide-gray-100">
                {byCust.data.items.map((r) => (
                  <tr key={r.customerId}>
                    <td className="td"><p className="font-medium text-gray-900">{r.customerName}</p><p className="font-mono text-xs text-brand-700">{r.customerNo}</p></td>
                    <td className="td">{r.memberName ? <><p className="font-medium text-gray-900">{r.memberName}</p><p className="font-mono text-xs text-brand-700">{r.memberCode}</p></> : r.referrerName ? <><p className="font-medium text-gray-900">{r.referrerName}</p><p className="font-mono text-xs text-brand-700">{r.referrerNo}</p></> : <span className="text-xs text-gray-400">{t('bonus.noMember')}</span>}</td>
                    <td className="td text-right">{fmtMoney(r.spent, lang)}</td><td className="td text-right font-semibold">{fmtMoney(r.bonus, lang)}</td>
                    <td className="td text-right">{fmtMoney(r.customer, lang)}</td><td className="td text-right">{fmtMoney(r.company, lang)}</td><td className="td text-right font-semibold text-brand-800">{fmtMoney(r.memberBonus, lang)}</td><td className="td text-right font-semibold text-brand-800">{fmtMoney(r.rep, lang)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="border-t-2 border-brand-100 bg-brand-50/60 font-bold text-brand-900"><tr>
                <td className="td" colSpan={2}>{t('bonus.colTotal')}</td>
                {['spent', 'bonus', 'customer', 'company', 'memberBonus', 'rep'].map((k) => <td key={k} className="td text-right">{fmtMoney(byCust.data.totals[k], lang)}</td>)}
              </tr></tfoot>
            </table>
          </div>
        )}
      </section>

      <SettingsCard onSaved={stats.reload} />

      <section className="card p-4 sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-semibold text-brand-900">{t('bonus.requests')}</h2>
          <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="input !w-auto" aria-label={t('common.status')}>
            <option value="">{t('bonus.allStatus')}</option><option value="pending">{t('bonus.statusPending')}</option><option value="paid">{t('bonus.statusPaid')}</option><option value="rejected">{t('bonus.statusRejected')}</option>
          </select>
        </div>
        {list.loading && !list.data ? <PageLoader /> : list.error ? <ErrorState onRetry={list.reload} /> : !list.data.items.length ? <EmptyState icon={Wallet} title={t('bonus.noRequests')} /> : (<>
          <ul className="divide-y divide-gray-100">
            {list.data.items.map((w) => (
              <li key={w._id} className="space-y-3 py-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-semibold text-gray-900">{w.customerId?.fullName} <span className="font-mono text-xs text-brand-700">{w.customerId?.customerNo}</span></p>
                    <p className="text-xs text-gray-500">{t('bonus.requestedOn')}: {fmtDateTime(w.createdAt, lang)}</p>
                    {w.status !== 'pending' && w.processedBy?.name && <p className="text-xs text-gray-500">{t('bonus.handledBy')}: {w.processedBy.name} · {fmtDate(w.processedAt, lang)}{w.note ? ` · ${w.note}` : ''}</p>}
                  </div>
                  <div className="text-right"><p className="text-lg font-bold text-brand-900">{fmtMoney(w.grossAmount, lang)}</p><Badge color={STATUS_COLOR[w.status]}>{t(`bonus.status${w.status[0].toUpperCase()}${w.status.slice(1)}`)}</Badge></div>
                </div>
                <dl className="grid grid-cols-3 gap-2 text-center text-xs">
                  <div className="rounded-xl bg-brand-50/60 p-2"><dt className="text-gray-500">{t('bonus.toCustomer')} ({w.rates?.customer}%)</dt><dd className="mt-0.5 text-sm font-semibold text-brand-900">{fmtMoney(w.customerAmount, lang)}</dd></div>
                  <div className="rounded-xl bg-brand-50/60 p-2"><dt className="text-gray-500">{t('bonus.toCompany')} ({w.rates?.company}%)</dt><dd className="mt-0.5 text-sm font-semibold text-brand-900">{fmtMoney(w.companyAmount, lang)}</dd></div>
                  <div className="rounded-xl bg-brand-50/60 p-2"><dt className="truncate text-gray-500">{t('bonus.toMember')} ({w.rates?.member}%){w.memberId ? ` — ${w.memberId.fullName}` : w.referrerId ? ` — ${w.referrerId.fullName} (${w.referrerId.customerNo})` : ''}</dt><dd className="mt-0.5 text-sm font-semibold text-brand-900">{fmtMoney(w.memberAmount, lang)}</dd></div>
                </dl>
                {w.status === 'pending' && (
                  <div className="flex flex-wrap justify-end gap-2">
                    <button className="btn btn-outline btn-sm text-red-600" onClick={() => { setActing({ w, status: 'rejected' }); setNote(''); }}><XCircle className="h-4 w-4" />{t('bonus.reject')}</button>
                    <button className="btn btn-primary btn-sm" onClick={() => { setActing({ w, status: 'paid' }); setNote(''); }}><CheckCircle2 className="h-4 w-4" />{t('bonus.markPaid')}</button>
                  </div>
                )}
              </li>
            ))}
          </ul>
          <Pagination page={list.data.page} pages={list.data.pages} total={list.data.total} onPage={setPage} />
        </>)}
      </section>

      <Modal open={!!acting} onClose={() => !busy && setActing(null)} title={acting?.status === 'paid' ? t('bonus.payTitle') : t('bonus.rejectTitle')}
        footer={<><button className="btn btn-outline" onClick={() => setActing(null)} disabled={busy}>{t('common.cancel')}</button>
          <button className={`btn ${acting?.status === 'paid' ? 'btn-primary' : 'btn-danger'}`} onClick={act} disabled={busy}>{busy && <Spinner className="h-4 w-4" />}{acting?.status === 'paid' ? t('bonus.markPaid') : t('bonus.reject')}</button></>}>
        {acting && (
          <div className="space-y-4">
            <p className="text-sm text-gray-700"><b>{acting.w.customerId?.fullName}</b> — {fmtMoney(acting.w.grossAmount, lang)}<br />{acting.status === 'paid' ? `${t('bonus.toCustomer')}: ${fmtMoney(acting.w.customerAmount, lang)}` : ''}</p>
            <p className="rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-900">{acting.status === 'paid' ? t('bonus.payMsg') : t('bonus.rejectMsg')}</p>
            <Field label={t('bonus.note')}><textarea rows={2} maxLength={300} className="input" value={note} onChange={(e) => setNote(e.target.value)} /></Field>
          </div>
        )}
      </Modal>
    </div>
  );
}
