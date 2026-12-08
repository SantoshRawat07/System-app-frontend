import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Mail, ShoppingBasket, UserCheck, UserCog, Users } from 'lucide-react';
import { useLang } from '../../context/LangContext';
import { useFetch } from '../../hooks/useApi';
import { Avatar, Badge, EmptyState, ErrorState, PageLoader } from '../../components/ui';
import { fmtDate } from '../../utils/format';

export default function Overview() {
  const { t, lang } = useLang();
  const { data, loading, error, reload } = useFetch('/admin/stats');
  if (loading) return <PageLoader />;
  if (error) return <ErrorState onRetry={reload} />;
  const s = data.stats;
  const cards = [
    { label: t('admin.totalCustomers'), value: s.totalCustomers, sub: `${s.memberCustomers} ${t('admin.viaMember')} · ${s.independentCustomers} ${t('admin.independent')}`, icon: Users, to: '/admin/customers' },
    { label: t('admin.totalMembers'), value: s.totalMembers, icon: UserCog, to: '/admin/members' },
    { label: t('admin.activeMembers'), value: s.activeMembers, icon: UserCheck, to: '/admin/members' },
    { label: t('admin.totalServices'), value: s.totalServices, sub: `${s.activeServices} ${t('admin.published')}`, icon: ShoppingBasket, to: '/admin/services' },
    { label: t('admin.newMessages'), value: s.newMessages, icon: Mail, to: '/admin/messages', highlight: s.newMessages > 0 },
  ];
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-5">
        {cards.map((c, i) => (
          <motion.div key={c.label} className={i === 0 ? 'col-span-2 xl:col-span-1' : 'min-w-0'} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
            <Link to={c.to} className={`card flex h-full items-start gap-3 p-3 sm:gap-4 sm:p-5 transition hover:-translate-y-0.5 hover:shadow-lift ${c.highlight ? 'border-amber-300' : ''}`}>
              <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl sm:h-12 sm:w-12 sm:rounded-2xl ${c.highlight ? 'bg-amber-100 text-amber-700' : 'bg-brand-100 text-brand-700'}`}><c.icon className="h-6 w-6" /></span>
              <div className="min-w-0"><p className="text-2xl font-bold text-brand-900 sm:text-3xl">{c.value}</p><p className="text-sm text-gray-600">{c.label}</p>{c.sub && <p className="mt-0.5 text-xs text-gray-400">{c.sub}</p>}</div>
            </Link>
          </motion.div>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-2">
        <section className="card min-w-0 p-4 sm:p-5">
          <h2 className="mb-3 font-semibold text-brand-900">{t('admin.recentRegs')}</h2>
          {!data.recentCustomers.length ? <EmptyState icon={Users} /> : (
            <ul className="divide-y divide-gray-100">
              {data.recentCustomers.map((c) => (
                <li key={c._id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-3 sm:flex-nowrap">
                  <Avatar src={c.photo} name={c.fullName} />
                  <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{c.fullName}</p><p className="truncate text-xs text-gray-500">{c.email}</p></div>
                  <div className="flex w-full items-center justify-between gap-2 pl-[3.25rem] sm:block sm:w-auto sm:pl-0 sm:text-right"><Badge color={c.memberId ? 'blue' : 'gray'}>{c.memberId ? c.memberId.fullName : t('admin.independent')}</Badge><p className="text-xs text-gray-400 sm:mt-1">{fmtDate(c.createdAt, lang)}</p></div>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="card min-w-0 p-4 sm:p-5">
          <h2 className="mb-3 font-semibold text-brand-900">{t('admin.recentMsgs')}</h2>
          {!data.recentMessages.length ? <EmptyState icon={Mail} title={t('admin.noMessages')} /> : (
            <ul className="divide-y divide-gray-100">
              {data.recentMessages.map((m) => (
                <li key={m._id} className="py-3">
                  <div className="flex items-center justify-between gap-2"><p className="truncate text-sm font-medium">{m.subject}</p>{m.status === 'new' && <Badge color="amber">{t('admin.statusNew')}</Badge>}</div>
                  <p className="truncate text-xs text-gray-500">{m.fullName} · {fmtDate(m.createdAt, lang)}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
