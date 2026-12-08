import { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { useLang } from '../context/LangContext';
import { useContent } from '../context/ContentContext';
import { useFetch } from '../hooks/useApi';
import { EmptyState, ErrorState, Modal, PageLoader, Reveal, SectionHeading } from '../components/ui';
import { getIcon } from '../utils/icons';
import { assetUrl } from '../services/api';

export default function Services() {
  const { pick, field, t } = useLang();
  const { content } = useContent();
  const { data, loading, error, reload } = useFetch('/public/services');
  const [open, setOpen] = useState(null);
  const s = content.servicesSection;
  return (
    <section id="services" className="section bg-brand-50">
      <div className="container-x">
        <SectionHeading title={pick(s.title)} subtitle={pick(s.subtitle)} />
        {loading ? <PageLoader /> : error ? <ErrorState onRetry={reload} /> : !data.items.length ? <EmptyState title={t('services.empty')} /> : (
          <div className="grid gap-3 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3 xl:grid-cols-4">
            {data.items.map((sv, i) => {
              const Icon = getIcon(sv.icon);
              return (
                <Reveal key={sv._id} delay={Math.min(i, 5) * 0.06}>
                  <motion.article whileHover={{ y: -6 }} transition={{ type: 'spring', stiffness: 300, damping: 22 }} className="card flex h-full flex-col overflow-hidden">
                    {sv.image && <img src={assetUrl(sv.image)} alt="" loading="lazy" className="aspect-[16/9] w-full object-cover" />}
                    <div className="flex flex-1 gap-4 p-4 sm:flex-col sm:gap-0 sm:p-6">
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl sm:mb-4 sm:h-12 sm:w-12 sm:rounded-2xl bg-brand-100 text-brand-700"><Icon className="h-6 w-6" /></span>
                      <div className="flex min-w-0 flex-1 flex-col">
                      <h3 className="text-base sm:text-lg font-semibold text-brand-900">{field(sv, 'title')}</h3>
                      <p className="mt-2 flex-1 text-sm leading-relaxed text-gray-600">{field(sv, 'description')}</p>
                      <button onClick={() => setOpen(sv)} className="mt-2 inline-flex min-h-10 w-fit items-center sm:mt-5 gap-1.5 text-sm font-semibold text-brand-700 transition-colors hover:text-brand-900">
                        {pick(s.learnMore)} <ArrowRight className="h-4 w-4" />
                      </button>
                      </div>
                    </div>
                  </motion.article>
                </Reveal>
              );
            })}
          </div>
        )}
      </div>
      <Modal open={!!open} onClose={() => setOpen(null)} title={open ? field(open, 'title') : ''} footer={<button className="btn btn-primary" onClick={() => setOpen(null)}>{t('services.close')}</button>}>
        {open && (
          <div className="space-y-4">
            {open.image && <img src={assetUrl(open.image)} alt="" className="aspect-[16/9] w-full rounded-2xl object-cover" />}
            <p className="text-gray-700">{field(open, 'description')}</p>
            {field(open, 'details') && <p className="whitespace-pre-line text-sm leading-relaxed text-gray-600">{field(open, 'details')}</p>}
          </div>
        )}
      </Modal>
    </section>
  );
}
