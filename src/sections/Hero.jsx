import { motion } from 'framer-motion';
import { ArrowRight, Mail, ShieldCheck, ShoppingBasket, Users, Wheat } from 'lucide-react';
import { useLang } from '../context/LangContext';
import { useContent } from '../context/ContentContext';
import { useSectionNav } from '../layouts/PublicLayout';
import { assetUrl } from '../services/api';

const float = (d = 0) => ({ animate: { y: [0, -8, 0] }, transition: { duration: 6, repeat: Infinity, ease: 'easeInOut', delay: d } });

export default function Hero() {
  const { pick, t } = useLang();
  const { content } = useContent();
  const goTo = useSectionNav();
  const h = content.hero;
  const vals = content.values || [];
  return (
    <section id="home" className="relative overflow-hidden bg-gradient-to-b from-brand-50 to-white">
      {/* subtle animated background shapes */}
      <motion.div aria-hidden className="absolute -left-24 top-10 h-72 w-72 rounded-full bg-brand-200/50 blur-3xl" animate={{ x: [0, 30, 0], y: [0, 20, 0] }} transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }} />
      <motion.div aria-hidden className="absolute -right-24 bottom-0 h-80 w-80 rounded-full bg-brand-300/30 blur-3xl" animate={{ x: [0, -30, 0], y: [0, -20, 0] }} transition={{ duration: 16, repeat: Infinity, ease: 'easeInOut' }} />

      <div className="container-x relative grid items-center gap-10 px-4 py-8 sm:px-6 md:py-20 lg:grid-cols-2 lg:gap-14 lg:py-28">
        <div>
          <motion.span initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}
            className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-brand-800">
            <ShieldCheck className="h-4 w-4 text-brand-600" /> {t('hero.badge')}
          </motion.span>
          <motion.h1 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.08 }}
            className="mt-5 text-[1.65rem] font-bold leading-[1.35] tracking-tight text-brand-900 sm:text-4xl lg:text-5xl lg:leading-[1.2]">{pick(h.title)}</motion.h1>
          <motion.p initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.16 }} className="mt-5 text-lg font-medium text-brand-700">{pick(h.subtitle)}</motion.p>
          <motion.p initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.24 }} className="mt-4 max-w-xl text-base leading-relaxed text-gray-600">{pick(h.intro)}</motion.p>
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.32 }} className="mt-8 flex flex-col gap-3 sm:flex-row">
            <motion.a whileHover={{ y: -2 }} whileTap={{ scale: 0.98 }} href="/#services" onClick={goTo('services')} className="btn btn-primary px-6">{pick(h.primaryCta)}<ArrowRight className="h-4 w-4" /></motion.a>
            <motion.a whileHover={{ y: -2 }} whileTap={{ scale: 0.98 }} href="/#contact" onClick={goTo('contact')} className="btn btn-outline px-6"><Mail className="h-4 w-4" />{pick(h.secondaryCta)}</motion.a>
          </motion.div>
        </div>

        <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.7, delay: 0.2 }} className="relative mx-auto w-full max-w-md lg:max-w-none">
          {h.image ? (
            <div className="overflow-hidden rounded-[2rem] border-4 border-white shadow-lift">
              <img src={assetUrl(h.image)} alt="" className="aspect-[4/3] w-full object-cover" />
            </div>
          ) : (
            <div className="relative aspect-[4/3] overflow-hidden rounded-[2rem] bg-brand-800 shadow-lift">
              <Wheat aria-hidden className="absolute -right-6 -top-6 h-64 w-64 rotate-12 text-brand-700" strokeWidth={1} />
              <Wheat aria-hidden className="absolute -bottom-10 -left-6 h-48 w-48 -rotate-12 text-brand-700/70" strokeWidth={1} />
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="flex h-28 w-28 items-center justify-center rounded-3xl bg-brand-300 text-brand-900 shadow-lift"><ShoppingBasket className="h-14 w-14" strokeWidth={1.6} /></div>
              </div>
            </div>
          )}
          <motion.div {...float(0)} className="absolute left-3 top-4 flex items-center gap-2 rounded-2xl bg-white px-3.5 py-2.5 shadow-lift sm:-left-6">
            <span className="rounded-lg bg-brand-100 p-1.5 text-brand-700"><ShieldCheck className="h-4 w-4" /></span>
            <span className="text-sm font-semibold text-brand-900">{pick(vals[0]?.title)}</span>
          </motion.div>
          <motion.div {...float(1.5)} className="absolute bottom-4 right-3 flex items-center gap-2 rounded-2xl bg-white px-3.5 py-2.5 shadow-lift sm:-right-6">
            <span className="rounded-lg bg-brand-100 p-1.5 text-brand-700"><Users className="h-4 w-4" /></span>
            <span className="text-sm font-semibold text-brand-900">{pick(vals[5]?.title)}</span>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
