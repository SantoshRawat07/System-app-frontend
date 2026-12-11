import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { BookOpen, Briefcase, Home, Mail, Menu, Phone, Sparkles, UserRound, Users, X, Heart, Store } from 'lucide-react';
import { useLang } from '../context/LangContext';
import { useContent } from '../context/ContentContext';
import { useAuth } from '../context/AuthContext';
import { LanguageSwitcher, Logo } from '../components/brand';
import Footer from '../sections/Footer';

export const SECTIONS = [
  { id: 'home', key: 'home', icon: Home },
  { id: 'about', key: 'about', icon: BookOpen },
  { id: 'services', key: 'services', icon: Briefcase },
  { id: 'values', key: 'values', icon: Sparkles },
  { id: 'members', key: 'members', icon: Users },
  { id: 'contact', key: 'contact', icon: Phone },
];

function useScrollSpy(enabled) {
  const [active, setActive] = useState('home');
  useEffect(() => {
    if (!enabled) return;
    const els = SECTIONS.map((s) => document.getElementById(s.id)).filter(Boolean);
    if (!els.length) return;
    const onScroll = () => {
      const y = window.scrollY + window.innerHeight * 0.35;
      let cur = 'home';
      els.forEach((el) => { if (el.offsetTop <= y) cur = el.id; });
      if (window.innerHeight + window.scrollY >= document.body.scrollHeight - 4) cur = els[els.length - 1].id;
      setActive(cur);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    const i = setInterval(onScroll, 1500); // content may change heights after load
    return () => { window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); clearInterval(i); };
  }, [enabled]);
  return active;
}

export function useSectionNav() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  return (id) => (e) => {
    e?.preventDefault();
    if (pathname === '/') {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      window.history.replaceState(null, '', id === 'home' ? '/' : `/#${id}`);
    } else navigate(id === 'home' ? '/' : `/#${id}`);
  };
}

export default function PublicLayout() {
  const { t, pick } = useLang();
  const { content } = useContent();
  const { customer } = useAuth();
  const { pathname } = useLocation();
  const goTo = useSectionNav();
  const active = useScrollSpy(pathname === '/');
  const [scrolled, setScrolled] = useState(false);
  const [menu, setMenu] = useState(false);

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    on(); window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  useEffect(() => setMenu(false), [pathname]);

  const label = (s) => (content?.nav?.[s.key] ? pick(content.nav[s.key]) : t(`nav.${s.key}`));
  const accountTo = customer ? '/account' : '/login';
  const accountLabel = customer ? t('nav.account') : t('nav.login');

  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[200] focus:rounded-lg focus:bg-white focus:px-3 focus:py-2">{t('common.skipToContent')}</a>
      <header className={`sticky top-0 z-50 border-b transition-all duration-300 ${scrolled ? 'border-brand-100 bg-white/95 shadow-soft backdrop-blur' : 'border-transparent bg-white'}`}>
        <div className="container-x flex h-16 items-center justify-between gap-3 px-4 sm:px-6">
          <Logo onClick={goTo('home')} />
          <nav className="hidden items-center gap-1 xl:flex" aria-label="Primary">
            {SECTIONS.map((s) => (
              <a key={s.id} href={`/#${s.id}`} onClick={goTo(s.id)} aria-current={active === s.id ? 'true' : undefined}
                className={`rounded-lg px-3 py-2 text-sm font-medium transition-colors ${active === s.id && pathname === '/' ? 'bg-brand-100 text-brand-900' : 'text-gray-600 hover:bg-brand-50 hover:text-brand-900'}`}>{label(s)}</a>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <LanguageSwitcher />
            <Link to="/market" aria-label={t('nav.market')} className="btn btn-soft btn-sm !px-2.5"><Store className="h-4 w-4" /><span className="hidden sm:inline">{t('nav.market')}</span></Link>
            <Link to={accountTo} className="btn btn-primary btn-sm hidden md:inline-flex"><UserRound className="h-4 w-4" />{accountLabel}</Link>
            <button className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-brand-900 hover:bg-brand-100 xl:hidden" onClick={() => setMenu((m) => !m)} aria-label={t('nav.menu')} aria-expanded={menu}>
              {menu ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
        <AnimatePresence>
          {menu && (
            <motion.nav initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.2 }}
              className="overflow-hidden border-t border-brand-100 bg-white xl:hidden" aria-label="Menu">
              <div className="container-x grid grid-cols-2 gap-2 px-4 py-4 sm:grid-cols-3 sm:px-6">
                {SECTIONS.map((s) => (
                  <a key={s.id} href={`/#${s.id}`} onClick={(e) => { goTo(s.id)(e); setMenu(false); }}
                    className={`flex items-center gap-2 rounded-xl px-3 py-3 text-sm font-medium ${active === s.id ? 'bg-brand-100 text-brand-900' : 'text-gray-700 hover:bg-brand-50'}`}><s.icon className="h-4 w-4 text-brand-600" />{label(s)}</a>
                ))}
              </div>
            </motion.nav>
          )}
        </AnimatePresence>
      </header>

      <main id="main" className="flex-1"><Outlet /></main>
      <Footer />

      {/* Mobile bottom navigation */}
      <nav className="fixed inset-x-0 bottom-0 z-50 border-t border-brand-100 bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_24px_-12px_rgba(23,64,42,0.25)] backdrop-blur md:hidden" aria-label="Mobile">
        <ul className="grid grid-cols-6">
          {SECTIONS.filter((s) => s.id !== 'values').map((s) => {
            const on = pathname === '/' && active === s.id;
            return (
              <li key={s.id}>
                <a href={`/#${s.id}`} onClick={goTo(s.id)} aria-current={on ? 'true' : undefined}
                  className={`relative flex h-16 flex-col items-center justify-center gap-0.5 px-0.5 text-[11px] font-medium leading-tight ${on ? 'text-brand-800' : 'text-gray-500'}`}>
                  {on && <motion.span layoutId="bn-active" className="absolute inset-x-2 top-0 h-0.5 rounded-full bg-brand-600" />}
                  <s.icon className={`h-5 w-5 ${on ? 'text-brand-700' : ''}`} />
                  <span className="max-w-full truncate">{t(`nav.${s.key}`)}</span>
                </a>
              </li>
            );
          })}
          <li>
            <NavLink to={accountTo} aria-label={accountLabel}
              className={({ isActive }) => `flex h-16 flex-col items-center justify-center gap-0.5 px-0.5 text-[11px] font-semibold leading-tight ${isActive ? 'text-brand-900' : 'text-brand-800'}`}>
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-800 text-white"><UserRound className="h-4 w-4" /></span>
              <span className="max-w-full truncate">{customer ? t('nav.accountShort') : t('nav.loginShort')}</span>
            </NavLink>
          </li>
        </ul>
      </nav>
    </div>
  );
}
export { Mail, Heart };
