import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ChevronDown, ChevronRight, Coins, CornerDownRight, LayoutList, Pencil, Percent, Plus, ShoppingBasket, Trash2, Wallet } from 'lucide-react';
import { useLang } from '../../context/LangContext';
import { useToast } from '../../context/ToastContext';
import { useFetch } from '../../hooks/useApi';
import api, { errMsg } from '../../services/api';
import { ConfirmDialog, ErrorState, Field, Modal, PageLoader, Spinner } from '../../components/ui';
import { fill, fmtMoney } from '../../utils/format';

function EditModal({ items, serviceCharge, repShare, onClose, onSaved }) {
  const { t } = useLang();
  const toast = useToast();
  const [rows, setRows] = useState(() => items.map(({ nameNe, nameEn, percent, rep, child, repOnAmount }, id) => ({ id, nameNe, nameEn, rep, child, repOnAmount, percent: String(percent) })));
  const [charge, setCharge] = useState(String(serviceCharge));
  const [share, setShare] = useState(String(repShare));
  const [removing, setRemoving] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = (id, k, v) => setRows((r) => r.map((x) => (x.id === id ? { ...x, [k]: v } : x)));
  const total = Math.round(rows.reduce((a, r) => a + (r.child ? 0 : Number(r.percent) || 0), 0) * 100) / 100;
  const save = async (e) => {
    e.preventDefault(); setBusy(true);
    try { await api.put('/admin/expenses', { serviceCharge: Number(charge), repShare: Number(share), items: rows.map((r) => ({ nameNe: r.nameNe.trim(), nameEn: r.nameEn.trim(), percent: Number(r.percent), rep: !!r.rep, child: !!r.child, repOnAmount: !!r.repOnAmount })) }); toast.success(t('common.saved')); onSaved(); onClose(); }
    catch (er) { toast.error(errMsg(er, t('common.errorGeneric'))); } finally { setBusy(false); }
  };
  return (
    <Modal open wide onClose={onClose} title={t('exp.edit')}>
      <form onSubmit={save} className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label={`${t('exp.charge')} (%)`}><input required type="number" min="0" max="100" step="any" inputMode="decimal" className="input" value={charge} onChange={(e) => setCharge(e.target.value)} /></Field>
          <Field label={`${t('exp.rep')} (%)`}><input required type="number" min="0" max="100" step="any" inputMode="decimal" className="input" value={share} onChange={(e) => setShare(e.target.value)} /></Field>
        </div>
        {rows.map((r, n) => (
          <div key={r.id} className="grid grid-cols-[1fr_5rem_auto] gap-2 border-b border-gray-100 pb-3 sm:grid-cols-[1fr_1fr_6rem_auto] sm:border-0 sm:pb-0">
            <input required maxLength={80} className="input col-span-3 sm:col-span-1" aria-label={t('exp.nameNe')} placeholder={t('exp.nameNe')} value={r.nameNe} onChange={(e) => set(r.id, 'nameNe', e.target.value)} />
            <input required maxLength={80} className="input" aria-label={t('exp.nameEn')} placeholder={t('exp.nameEn')} value={r.nameEn} onChange={(e) => set(r.id, 'nameEn', e.target.value)} />
            <input required type="number" min="0" max="100" step="any" inputMode="decimal" className="input" aria-label="%" value={r.percent} onChange={(e) => set(r.id, 'percent', e.target.value)} />
            <button type="button" disabled={rows.length === 1} onClick={() => setRemoving(r)} aria-label={t('common.delete')} className="rounded-lg p-2 text-red-500 hover:bg-red-50 disabled:opacity-30"><Trash2 className="h-4 w-4" /></button>
            <label className="col-span-3 flex items-center gap-2 text-sm text-gray-600 sm:col-span-4"><input type="checkbox" className="h-4 w-4 accent-brand-600" checked={!!r.rep} onChange={(e) => set(r.id, 'rep', e.target.checked)} />{t('exp.repApply')}</label>
            {n > 0 && <label className="col-span-3 flex items-center gap-2 text-sm text-gray-600 sm:col-span-4"><input type="checkbox" className="h-4 w-4 accent-brand-600" checked={!!r.child} onChange={(e) => set(r.id, 'child', e.target.checked)} />{t('exp.isSub')}</label>}
          </div>
        ))}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button type="button" className="btn btn-outline" onClick={() => setRows((r) => [...r, { id: Math.max(...r.map((x) => x.id)) + 1, nameNe: '', nameEn: '', percent: '0', rep: false, child: false }])}><Plus className="h-4 w-4" />{t('exp.add')}</button>
          <p className="font-bold text-brand-900">{t('bonus.colTotal')}: {total}%</p>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" className="btn btn-outline" onClick={onClose} disabled={busy}>{t('common.cancel')}</button>
          <button className="btn btn-primary" disabled={busy || total > 100}>{busy && <Spinner className="h-4 w-4" />}{t('common.save')}</button>
        </div>
      </form>
      <ConfirmDialog open={!!removing} onClose={() => setRemoving(null)} message={removing?.nameNe || removing?.nameEn}
        onConfirm={() => { setRows((r) => r.filter((x) => x.id !== removing.id)); setRemoving(null); }} />
    </Modal>
  );
}

// Same layout as the Bonus page (cards, then a titled table), for the full list and for a single head.
function ExpenseView({ title, rows, totals, sales, serviceCharge, repShare, indent }) {
  const { t, lang } = useLang();
  const money = (v) => fmtMoney(v, lang);
  const cards = [
    { label: t('exp.sales'), value: money(sales.total), icon: ShoppingBasket },
    { label: t('exp.amount'), value: money(totals.amount), sub: `${t('exp.totalRate')} ${totals.percent}%`, icon: Percent },
    { label: `${t('exp.charge')} (${serviceCharge}%)`, value: money(totals.charge), icon: Coins },
    { label: t('exp.remaining'), value: money(totals.remaining), sub: `${t('exp.rep')} ${money(totals.repAmount)} · ${t('exp.today')}: ${money(totals.today)}`, icon: Wallet, highlight: true },
  ];
  const cell = 'td whitespace-nowrap text-right';
  const th = 'th text-right';
  return (
    <>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {cards.map((c) => (
          <div key={c.label} className={`card flex min-w-0 flex-col gap-2 p-3 sm:p-4 ${c.highlight ? 'border-amber-300' : ''}`}>
            <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${c.highlight ? 'bg-amber-100 text-amber-700' : 'bg-brand-100 text-brand-700'}`}><c.icon className="h-5 w-5" /></span>
            <div className="min-w-0"><p className="truncate text-lg font-bold text-brand-900">{c.value}</p><p className="text-xs text-gray-600 sm:text-sm">{c.label}</p>{c.sub && <p className="mt-0.5 text-[11px] leading-snug text-gray-400">{c.sub}</p>}</div>
          </div>
        ))}
      </div>
      <section className="card overflow-hidden">
        <h2 className="flex items-center gap-2 p-4 font-semibold text-brand-900 sm:px-6"><Coins className="h-5 w-5 text-brand-600" />{title}</h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-sm">
            <thead className="border-y border-gray-100 bg-brand-50/60"><tr><th className="th">{t('exp.head')}</th><th className={th}>%</th><th className={th}>{t('exp.amount')}</th><th className={th}>{t('exp.charge')} ({serviceCharge}%)</th><th className={th}>{t('exp.rep')} ({repShare}%)</th><th className={th}>{t('exp.remaining')}</th><th className={th}>{t('exp.today')}</th></tr></thead>
            <tbody className="divide-y divide-gray-100">
              {rows.map((i, n) => (
                <tr key={n}><td className={`td font-medium text-gray-900 ${i.child && indent ? '!pl-10' : ''}`}>{lang === 'ne' ? i.nameNe : i.nameEn}</td><td className={cell}>{i.percent}%</td><td className={cell}>{money(i.amount)}</td><td className={`${cell} text-red-600`}>− {money(i.charge)}</td><td className={`${cell} text-red-600`}>{i.rep ? `− ${money(i.repAmount)}` : '—'}</td><td className={`${cell} font-semibold`}>{money(i.remaining)}</td><td className={cell}>{money(i.today)}</td></tr>
              ))}
            </tbody>
            {rows.length > 1 && <tfoot className="border-t-2 border-brand-100 bg-brand-50/60 font-bold text-brand-900"><tr><td className="td">{t('bonus.colTotal')}</td><td className={cell}>{totals.percent}%</td><td className={cell}>{money(totals.amount)}</td><td className={cell}>− {money(totals.charge)}</td><td className={cell}>− {money(totals.repAmount)}</td><td className={cell}>{money(totals.remaining)}</td><td className={cell}>{money(totals.today)}</td></tr></tfoot>}
          </table>
        </div>
        {rows.some((i) => i.repOnAmount && i.rep) && <p className="px-4 py-3 text-xs text-gray-500 sm:px-6">{fill(t('exp.subNote'), { rate: repShare })}</p>}
      </section>
    </>
  );
}

export default function Expenses() {
  const { t, lang } = useLang();
  const { data, error, reload } = useFetch('/admin/expenses');
  const [editing, setEditing] = useState(false);
  const [params, setParams] = useSearchParams(); // the open tab stays after a refresh
  if (error) return <ErrorState onRetry={reload} />;
  if (!data) return <PageLoader />;
  const { items, sales, totals, serviceCharge, repShare } = data;
  const active = items[Number(params.get('head')) - 1]; // undefined means the full list
  const name = (i) => (lang === 'ne' ? i.nameNe : i.nameEn);
  // The head each row belongs to: itself, or the one it is listed under.
  const parents = items.map((i, n) => (i.child ? items.slice(0, n).findLast((p) => !p.child) : i));
  const activeParent = active && parents[items.indexOf(active)];
  const subRows = active?.subCount ? items.filter((i, n) => i.child && parents[n] === active) : null;
  const tab = (key, selected, label, extra, onClick) => (
    <button key={key} type="button" onClick={onClick} aria-current={selected ? 'page' : undefined}
      className={`flex min-h-11 shrink-0 items-center justify-between gap-3 whitespace-nowrap rounded-xl px-3.5 text-left text-sm font-medium transition-colors lg:w-full lg:whitespace-normal ${selected ? 'bg-brand-900 text-white' : 'text-brand-900 hover:bg-brand-100'}`}>
      <span className="flex items-center gap-2">{label}</span>{extra && <span className="text-xs opacity-70">{extra}</span>}
    </button>
  );
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="rounded-xl bg-brand-50 px-4 py-3 text-sm text-brand-800">{t('exp.hint')}</p>
        <button className="btn btn-primary" onClick={() => setEditing(true)}><Pencil className="h-4 w-4" />{t('exp.edit')}</button>
      </div>
      <div className="grid gap-4 lg:grid-cols-[13rem_minmax(0,1fr)] lg:items-start">
      <nav className="card flex min-w-0 gap-1 overflow-x-auto p-2 lg:sticky lg:top-20 lg:flex-col" aria-label={t('exp.head')}>
        {tab('all', !active, <><LayoutList className="h-4 w-4" />{t('exp.all')}</>, null, () => setParams({}))}
        {items.map((i, n) => {
          if (i.child && parents[n] !== activeParent) return null; // sub-heads show once their head is clicked
          const arrow = i.subCount ? (activeParent === i ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />) : null;
          return tab(n, active === i, <>{i.child && <CornerDownRight className="h-4 w-4 opacity-60" />}{name(i)}</>, <span className="flex items-center gap-1">{i.percent}%{arrow}</span>, () => setParams({ head: n + 1 }));
        })}
      </nav>
      <div className="min-w-0 space-y-5">
      <ExpenseView title={active ? name(active) : t('exp.all')} rows={subRows || (active ? [active] : items)} totals={active || totals} sales={sales} serviceCharge={serviceCharge} repShare={repShare}
        indent={!active} />
      </div>
      </div>
      {editing && <EditModal items={items} serviceCharge={serviceCharge} repShare={repShare} onClose={() => setEditing(false)} onSaved={reload} />}
    </div>
  );
}
