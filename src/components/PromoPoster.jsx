import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, X } from 'lucide-react';
import { useLang } from '../context/LangContext';
import { useContent } from '../context/ContentContext';
import { logoSrc } from './brand';

let dismissed = false; // once closed, stays closed until the page is reloaded

// Advertisement poster shown once, right after the logo preloader.
export default function PromoPoster() {
  const { pick, t } = useLang();
  const { content } = useContent();
  const p = content?.poster;
  const pages = (p?.pages || []).filter((pg) => pg.items?.length);
  const wanted = !!p?.enabled && pages.length > 0;
  const [index, setIndex] = useState(0);
  const page = pages[index] || pages[0];
  const [open, setOpen] = useState(false);
  const close = () => { dismissed = true; setOpen(false); };

  useEffect(() => {
    if (!wanted || dismissed) return;
    const id = setTimeout(() => setOpen(true), 1100); // let the preloader fade out first
    return () => clearTimeout(id);
  }, [wanted]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === 'Escape' && close();
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow; document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [open]);

  return (
    <AnimatePresence>
      {open && wanted && (
        <div className="fixed inset-0 z-[95] flex items-center justify-center p-3 sm:p-6" role="dialog" aria-modal="true" aria-label={pick(page.title)}>
          <motion.div className="absolute inset-0 bg-brand-950/70" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={close} />
          <motion.div initial={{ opacity: 0, y: 40, scale: 0.94 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 24, scale: 0.97 }} transition={{ duration: 0.35, ease: 'easeOut' }}
            className="relative flex max-h-[94dvh] w-full max-w-xl flex-col rounded-md bg-white p-2 shadow-2xl">
            <button onClick={close} autoFocus aria-label={t('common.close')} className="absolute right-3 top-3 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-brand-900 text-white shadow-lift hover:bg-brand-800"><X className="h-5 w-5" /></button>
            <div className="flex min-h-0 flex-col border-4 border-double border-brand-700">
              <div key={index} className="min-h-0 overflow-y-auto px-4 py-5 sm:px-8">
                <div className="text-center">
                  <img src={logoSrc(content)} alt="" className="mx-auto h-14 w-auto object-contain" />
                  <h2 className="mt-3 text-2xl font-extrabold leading-snug text-brand-800 sm:text-3xl">{pick(page.title)}</h2>
                  <p className="mt-1 text-lg font-bold leading-snug text-brand-900 sm:text-xl">{pick(content.brand.siteName)}</p>
                  <div className="mx-auto mt-3 h-1 w-20 rounded-full bg-brand-500" />
                </div>
                <ol className="mt-4 divide-y divide-dashed divide-brand-200">
                  {page.items.map((item, i) => (
                    <li key={i} className="flex gap-3 py-3">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-800 text-sm font-bold text-white">{i + 1}</span>
                      <p className="text-sm font-medium leading-relaxed text-gray-800 sm:text-base">{pick(item)}</p>
                    </li>
                  ))}
                </ol>
                {pick(page.note) && <p className="mt-2 text-center text-xs text-gray-500">{pick(page.note)}</p>}
              </div>
              <div className="border-t border-brand-100 p-3">
                {pages.length > 1 && <p className="mb-2 text-center text-xs font-semibold text-gray-500" aria-live="polite">{index + 1} / {pages.length}</p>}
                <div className="flex gap-2">
                  {index > 0 && <button onClick={() => setIndex(index - 1)} aria-label={t('common.prev')} className="btn btn-outline shrink-0"><ArrowLeft className="h-4 w-4" /></button>}
                  {index < pages.length - 1
                    ? <button key="next" onClick={() => setIndex(index + 1)} className="btn btn-primary flex-1">{pick(p.next)}<ArrowRight className="h-4 w-4" /></button>
                    : <button key="done" onClick={close} className="btn btn-primary flex-1">{pick(p.button)}<ArrowRight className="h-4 w-4" /></button>}
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
