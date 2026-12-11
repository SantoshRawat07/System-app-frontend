import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Banknote, Coins, Landmark } from 'lucide-react';
import { useLang } from '../../context/LangContext';
import { useFetch } from '../../hooks/useApi';
import { Avatar, ErrorState, PageLoader, StatusBadge } from '../../components/ui';
import { fill, fmtDate, fmtMoney } from '../../utils/format';

export const Stat = ({ label, value, sub }) => (
  <div className="rounded-xl bg-brand-50/70 p-3"><dt className="text-xs text-gray-500">{label}</dt><dd className="mt-0.5 text-lg font-bold text-brand-900">{value}</dd>{sub && <dd className="text-[11px] text-gray-400">{sub}</dd>}</div>
);

export default function Overview() {
  const { t, lang } = useLang();
  const me = useFetch('/member/me');
  const inv = useFetch('/member/investors');
  const m = me.data?.member, sh = me.data?.shareholding, e = me.data?.earnings;
  const fmt = (n) => Number(n).toLocaleString(lang === 'ne' ? 'ne-NP' : 'en-US');
  if (me.error) return <ErrorState onRetry={me.reload} />;
  if (!m) return <PageLoader />;
  const ie = inv.data?.earnings;
  return (
    <div className="space-y-5">
      <motion.section initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} className="card flex flex-wrap items-center gap-4 p-4 sm:p-6">
        <Avatar src={m.photo} name={m.fullName} size="h-16 w-16" text="text-xl" />
        <div className="min-w-0 flex-1 basis-40">
          <p className="text-sm text-brand-600">{t('mem.welcome')}</p>
          <h2 className="text-2xl font-bold text-brand-900">{m.fullName}</h2>
          <p className="text-sm text-gray-600">{lang === 'ne' && m.designationNe ? m.designationNe : m.designation} · <span className="font-mono font-semibold text-brand-700">{m.memberCode}</span></p>
        </div>
        <div className="flex w-full items-center justify-between gap-2 text-xs text-gray-500 sm:w-auto sm:flex-col sm:items-end"><StatusBadge status={m.status} /><span>{t('mem.joined')}: {fmtDate(m.joiningDate, lang)}</span></div>
      </motion.section>

      <div className="grid gap-5 lg:grid-cols-3">
        <section className="card overflow-hidden lg:col-span-1">
          <div className="bg-gradient-to-br from-brand-800 to-brand-900 p-5 text-white">
            <p className="flex items-center gap-2 text-sm text-brand-200"><Landmark className="h-4 w-4" />{t('mem.myShares')}</p>
            <p className="mt-2 text-4xl font-extrabold">{fmt(sh.percent)}%</p>
            <p className="text-xs text-brand-200">{t('mem.ofCompany')}</p>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/20"><div className="h-full rounded-full bg-white" style={{ width: `${Math.min(sh.percent, 100)}%` }} /></div>
          </div>
          <dl className="grid grid-cols-2 gap-2 p-4"><Stat label={t('mem.shares')} value={fmt(sh.shareKitta)} /><Stat label={t('mem.totalShares')} value={fmt(sh.totalShares)} /></dl>
        </section>

        <section className="card p-4 sm:p-6 lg:col-span-2">
          <h2 className="flex items-center gap-2 font-semibold text-brand-900"><Coins className="h-5 w-5 text-brand-600" />{t('mem.earnTitle')}</h2>
          <dl className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
            <Stat label={t('mem.earnTotal')} value={fmtMoney(e.total, lang)} />
            <Stat label={t('mem.earnToday')} value={fmtMoney(e.today, lang)} />
            <Stat label={t('mem.myCustomers')} value={fmt(e.customerCount)} />
            <Stat label={`${t('bonus.memberBonusRate')} (${e.memberShare}%)`} value={fmtMoney(e.memberBonus, lang)} />
            <Stat label={`${t('bonus.rep')} (${e.repRate}%)`} value={fmtMoney(e.rep, lang)} />
            <Stat label={t('mem.custSpent')} value={fmtMoney(e.customerSpent, lang)} />
            <Stat label={`${t('mem.keeps')} (${e.ownShare}%)`} value={fmtMoney(e.keeps, lang)} />
            <Stat label={`${t('mem.companyCut')} (${Math.round((100 - e.ownShare) * 100) / 100}%)`} value={fmtMoney(e.total - e.keeps, lang)} />
          </dl>
          <p className="mt-3 text-xs text-gray-500">{fill(t('mem.earnNote2'), { a: e.memberShare, b: e.repRate })}</p>
        </section>
      </div>

      {ie && (
        <section className="card p-4 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 font-semibold text-brand-900"><Banknote className="h-5 w-5 text-brand-600" />{t('mem.navInvestors')}</h2>
            <Link to="/member/investors" className="text-sm font-semibold text-brand-700 hover:underline">{t('common.view')}</Link>
          </div>
          <dl className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            <Stat label={t('inv.invested')} value={fmtMoney(ie.invested, lang)} />
            <Stat label={`${t('inv.earnOwn')} (${ie.ownShare}%)`} value={fmtMoney(ie.own, lang)} />
            <Stat label={`${t('inv.earnBridge')} (${ie.bridgeShare}%)`} value={fmtMoney(ie.bridge, lang)} />
            <Stat label={t('mem.earnTotal')} value={fmtMoney(ie.total, lang)} />
          </dl>
        </section>
      )}
    </div>
  );
}
