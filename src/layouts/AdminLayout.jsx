import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ClipboardList, Store, Wallet, Banknote, PiggyBank, PieChart, Coins, ExternalLink, FileText, IdCard, LayoutDashboard, LogOut, Mail, Menu, Receipt, Settings, ShoppingBasket, Target, UserCog, Users, X } from 'lucide-react';
import { useLang } from '../context/LangContext';
import { useAuth } from '../context/AuthContext';
import { useContent } from '../context/ContentContext';
import { LanguageSwitcher, logoSrc } from '../components/brand';
import { Avatar } from '../components/ui';

const NAV = [
  { to: '/admin', end: true, icon: LayoutDashboard, key: 'overview' },
  { to: '/admin/members', icon: UserCog, key: 'members' },
  { to: '/admin/customers', icon: Users, key: 'customers' },
  { to: '/admin/purchases', icon: Receipt, key: 'purchases' },
  { to: '/admin/market', icon: Store, key: 'market' },
  { to: '/admin/orders', icon: ClipboardList, key: 'orders' },
  { to: '/admin/bonus', icon: Coins, key: 'bonus' },
  { to: '/admin/member-bonus', icon: PieChart, key: 'memberBonus' },
  { to: '/admin/member-savings', icon: PiggyBank, key: 'memberSavings' },
  { to: '/admin/investors', icon: Banknote, key: 'investors' },
  { to: '/admin/expenses', icon: Wallet, key: 'expenses' },
  { to: '/admin/staff', icon: IdCard, key: 'staff' },
  { to: '/admin/services', icon: ShoppingBasket, key: 'services' },
  { to: '/admin/objectives', icon: Target, key: 'objectives' },
  { to: '/admin/content', icon: FileText, key: 'content' },
  { to: '/admin/messages', icon: Mail, key: 'messages' },
  { to: '/admin/settings', icon: Settings, key: 'settings' },
];

function SidebarBody({ onNavigate }) {
  const { t } = useLang();
  const { admin, logoutAdmin } = useAuth();
  const { content } = useContent();
  const navigate = useNavigate();
  return (
    <div className="flex h-full flex-col bg-brand-900 text-brand-100">
      <div className="px-4 pt-5 pb-3">
        <div className="mr-8 w-fit rounded-xl bg-white px-3 py-2 lg:mr-0"><img src={logoSrc(content)} alt="ABRP Pvt. Ltd." className="h-12 w-auto max-w-full object-contain" /></div>
        <p className="mt-2 text-xs text-brand-300">{t('admin.panel')}</p>
      </div>
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-2" aria-label="Admin">
        {NAV.map((n) => (
          <NavLink key={n.to} to={n.to} end={n.end} onClick={onNavigate}
            className={({ isActive }) => `flex min-h-11 items-center gap-3 rounded-xl px-3.5 text-sm font-medium transition-colors ${isActive ? 'bg-white/15 text-white' : 'hover:bg-white/10 hover:text-white'}`}>
            <n.icon className="h-[18px] w-[18px]" />{t(`admin.${n.key}`)}
          </NavLink>
        ))}
        <a href="/" target="_blank" rel="noreferrer" className="flex min-h-11 items-center gap-3 rounded-xl px-3.5 text-sm font-medium hover:bg-white/10 hover:text-white"><ExternalLink className="h-[18px] w-[18px]" />{t('admin.viewWebsite')}</a>
      </nav>
      <div className="border-t border-white/10 p-4">
        <div className="mb-3 flex items-center gap-3"><Avatar name={admin?.fullName} size="h-9 w-9" /><div className="min-w-0 leading-tight"><p className="truncate text-sm font-semibold text-white">{admin?.fullName}</p><p className="truncate text-xs text-brand-300">{admin?.email}</p></div></div>
        <button onClick={() => { logoutAdmin(); navigate('/admin/login'); }} className="flex min-h-10 w-full items-center justify-center gap-2 rounded-xl bg-white/10 text-sm font-medium text-white hover:bg-white/20"><LogOut className="h-4 w-4" />{t('common.logout')}</button>
      </div>
    </div>
  );
}

export default function AdminLayout() {
  const { t } = useLang();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [pathname]);
  const current = NAV.find((n) => (n.end ? pathname === n.to : pathname.startsWith(n.to))) || NAV[0];

  return (
    <div className="min-h-dvh bg-brand-50/50">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 lg:block"><SidebarBody /></aside>
      <AnimatePresence>
        {open && (
          <div className="fixed inset-0 z-[60] lg:hidden">
            <motion.div className="absolute inset-0 bg-brand-950/50" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)} />
            <motion.aside className="absolute inset-y-0 left-0 w-72 max-w-[85vw] shadow-lift" initial={{ x: '-100%' }} animate={{ x: 0 }} exit={{ x: '-100%' }} transition={{ type: 'tween', duration: 0.25 }}>
              <button onClick={() => setOpen(false)} aria-label={t('common.close')} className="absolute right-3 top-4 z-10 rounded-lg p-1.5 text-brand-200 hover:bg-white/10"><X className="h-5 w-5" /></button>
              <SidebarBody onNavigate={() => setOpen(false)} />
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-brand-100 bg-white/95 px-4 backdrop-blur sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button onClick={() => setOpen(true)} aria-label={t('nav.menu')} className="flex h-10 w-10 items-center justify-center rounded-xl text-brand-900 hover:bg-brand-100 lg:hidden"><Menu className="h-5 w-5" /></button>
            <h1 className="truncate text-lg font-semibold text-brand-900">{t(`admin.${current.key}`)}</h1>
          </div>
          <LanguageSwitcher />
        </header>
        <main className="mx-auto w-full max-w-7xl p-4 sm:p-6"><Outlet /></main>
      </div>
    </div>
  );
}
