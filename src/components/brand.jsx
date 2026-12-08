import { Link } from 'react-router-dom';
import { Globe, MessageCircle, Music2 } from 'lucide-react';
import { useLang } from '../context/LangContext';
import { useContent } from '../context/ContentContext';
import { assetUrl } from '../services/api';

// Website logo only, no typed name. An admin-uploaded logo wins over the bundled one.
export const logoSrc = (content) => (content?.brand?.logo ? assetUrl(content.brand.logo) : '/logo-horizontal.png');

export function Logo({ to = '/', light = false, onClick }) {
  const { content } = useContent();
  return (
    <Link to={to} onClick={onClick} className={`flex min-w-0 items-center ${light ? 'w-fit rounded-xl bg-white px-3 py-2' : ''}`}>
      <img src={logoSrc(content)} alt="ABRP Pvt. Ltd." className={`w-auto max-w-full object-contain ${light ? 'h-14' : 'h-11 min-[380px]:h-12'}`} />
    </Link>
  );
}

export function LanguageSwitcher({ dark = false }) {
  const { lang, setLang, t } = useLang();
  const base = 'min-h-9 rounded-full px-2.5 text-xs font-semibold transition-colors min-[380px]:px-3';
  return (
    <div role="group" aria-label="Language" className={`inline-flex rounded-full p-0.5 ${dark ? 'bg-white/10' : 'bg-brand-100'}`}>
      {['ne', 'en'].map((l) => (
        <button key={l} onClick={() => setLang(l)} aria-pressed={lang === l} lang={l} aria-label={t(`lang.${l}`)}
          className={`${base} ${lang === l ? (dark ? 'bg-white text-brand-900' : 'bg-brand-800 text-white shadow-sm') : dark ? 'text-brand-100 hover:text-white' : 'text-brand-800 hover:bg-brand-200'}`}>
          <span className="min-[380px]:hidden">{l === 'ne' ? 'ने' : 'EN'}</span><span className="hidden min-[380px]:inline">{t(`lang.${l}`)}</span>
        </button>
      ))}
    </div>
  );
}

const S = { fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', width: 18, height: 18, viewBox: '0 0 24 24' };
const Facebook = (p) => <svg {...S} {...p}><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" /></svg>;
const Instagram = (p) => <svg {...S} {...p}><rect width="20" height="20" x="2" y="2" rx="5" /><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" /><line x1="17.5" x2="17.51" y1="6.5" y2="6.5" /></svg>;
const Youtube = (p) => <svg {...S} {...p}><path d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17" /><path d="m10 15 5-3-5-3z" /></svg>;
const Twitter = (p) => <svg {...S} {...p}><path d="M22 4s-.7 2.1-2 3.4c1.6 10-9.4 17.3-18 11.6 2.2.1 4.4-.6 6-2C3 15.5.5 9.6 3 5c2.2 2.6 5.6 4.1 9 4-.9-4.2 4-6.6 7-3.8 1.1 0 3-1.2 3-1.2z" /></svg>;

export const SOCIAL = {
  facebook: { icon: Facebook, label: 'Facebook' }, instagram: { icon: Instagram, label: 'Instagram' }, youtube: { icon: Youtube, label: 'YouTube' },
  twitter: { icon: Twitter, label: 'X / Twitter' }, tiktok: { icon: Music2, label: 'TikTok' }, whatsapp: { icon: MessageCircle, label: 'WhatsApp' },
};

export function SocialLinks({ social, className = '', variant = 'light' }) {
  const items = Object.entries(SOCIAL).filter(([k]) => social?.[k]);
  if (!items.length) return null;
  const cls = variant === 'dark' ? 'bg-white/10 text-white hover:bg-white/20' : 'bg-brand-100 text-brand-800 hover:bg-brand-200';
  return (
    <div className={`flex flex-wrap gap-2 ${className}`}>
      {items.map(([k, { icon: Icon, label }]) => (
        <a key={k} href={social[k]} target="_blank" rel="noopener noreferrer" aria-label={label} title={label}
          className={`flex h-10 w-10 items-center justify-center rounded-full transition-colors ${cls}`}><Icon /></a>
      ))}
    </div>
  );
}
export { Globe };
