import { useState } from 'react';
import { Mail, MapPin, Phone } from 'lucide-react';
import { useLang } from '../context/LangContext';
import { useContent } from '../context/ContentContext';
import { useFetch } from '../hooks/useApi';
import { Logo, SocialLinks } from '../components/brand';
import { Modal } from '../components/ui';
import { useSectionNav, SECTIONS } from '../layouts/PublicLayout';

export default function Footer() {
  const { t, pick, field } = useLang();
  const { content } = useContent();
  const { data } = useFetch('/public/services');
  const goTo = useSectionNav();
  const [doc, setDoc] = useState(null);
  if (!content) return null;
  const { footer: f, contact: c, nav } = content;
  const services = (data?.items || []).slice(0, 6);
  const year = new Date().getFullYear();
  const head = 'mb-4 text-sm font-semibold uppercase tracking-wider text-brand-300';
  const link = 'text-sm text-brand-100/90 transition-colors hover:text-white';

  return (
    <footer className="bg-brand-900 text-white">
      <div className="container-x grid grid-cols-2 gap-x-4 gap-y-8 px-4 py-10 sm:px-6 md:gap-10 md:py-14 lg:grid-cols-4">
        <div className="col-span-2 space-y-4 lg:col-span-1">
          <Logo light onClick={goTo('home')} />
          <p className="text-sm leading-relaxed text-brand-100/90">{pick(f.description)}</p>
          <SocialLinks social={content.social} variant="dark" />
        </div>
        <div>
          <h3 className={head}>{t('footer.quickLinks')}</h3>
          <ul className="space-y-2.5">
            {SECTIONS.map((s) => <li key={s.id}><a href={`/#${s.id}`} onClick={goTo(s.id)} className={link}>{pick(nav[s.key])}</a></li>)}
          </ul>
        </div>
        <div>
          <h3 className={head}>{t('footer.services')}</h3>
          <ul className="space-y-2.5">
            {services.map((s) => <li key={s._id}><a href="/#services" onClick={goTo('services')} className={link}>{field(s, 'title')}</a></li>)}
          </ul>
        </div>
        <div className="col-span-2 md:col-span-1">
          <h3 className={head}>{t('footer.contact')}</h3>
          <ul className="space-y-3 text-sm text-brand-100/90">
            <li className="flex gap-2.5"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-300" /><span>{pick(c.address)}</span></li>
            {c.phone && <li className="flex gap-2.5"><Phone className="mt-0.5 h-4 w-4 shrink-0 text-brand-300" /><a className="hover:text-white" href={`tel:${c.phone}`}>{c.phone}</a></li>}
            {c.email && <li className="flex gap-2.5"><Mail className="mt-0.5 h-4 w-4 shrink-0 text-brand-300" /><a className="break-all hover:text-white" href={`mailto:${c.email}`}>{c.email}</a></li>}
          </ul>
        </div>
      </div>
      {/* bottom padding clears the fixed mobile navigation so nothing is hidden behind it */}
      <div className="border-t border-white/10 pb-[calc(5rem+env(safe-area-inset-bottom))] md:pb-0">
        <div className="container-x flex flex-col items-center justify-between gap-3 px-4 py-5 text-xs text-brand-100/80 sm:px-6 md:flex-row">
          <p>© {year} · {pick(f.copyright)}</p>
          <div className="flex gap-5">
            <button className="hover:text-white" onClick={() => setDoc('privacy')}>{t('footer.privacy')}</button>
            <button className="hover:text-white" onClick={() => setDoc('terms')}>{t('footer.terms')}</button>
          </div>
        </div>
      </div>
      <Modal open={!!doc} onClose={() => setDoc(null)} title={doc ? t(`footer.${doc}`) : ''} footer={<button className="btn btn-primary" onClick={() => setDoc(null)}>{t('common.close')}</button>}>
        <p className="whitespace-pre-line text-sm leading-relaxed text-gray-700">{doc && pick(f[`${doc}Content`])}</p>
      </Modal>
    </footer>
  );
}
