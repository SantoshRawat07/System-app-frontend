import { motion } from 'framer-motion';
import { Mail, Phone } from 'lucide-react';
import { useLang } from '../context/LangContext';
import { useContent } from '../context/ContentContext';
import { useFetch } from '../hooks/useApi';
import { Avatar, EmptyState, ErrorState, PageLoader, Reveal, SectionHeading } from '../components/ui';
import { assetUrl } from '../services/api';
import { Users } from 'lucide-react';

export default function Members() {
  const { pick, field, t } = useLang();
  const { content } = useContent();
  const { data, loading, error, reload } = useFetch('/public/members');
  const s = content.membersSection;
  return (
    <section id="members" className="section bg-brand-50">
      <div className="container-x">
        <SectionHeading title={pick(s.title)} subtitle={pick(s.subtitle)} />
        {loading ? <PageLoader /> : error ? <ErrorState onRetry={reload} /> : !data.items.length ? <EmptyState icon={Users} title={pick(s.empty)} /> : (
          <div className="grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-3 xl:grid-cols-4">
            {data.items.map((m, i) => (
              <Reveal key={m._id} delay={Math.min(i, 7) % 4 * 0.06}>
                <motion.article whileHover={{ y: -6 }} transition={{ type: 'spring', stiffness: 300, damping: 22 }} className="card flex h-full flex-col items-center p-3 text-center sm:p-6">
                  {m.photo ? (
                    <img src={assetUrl(m.photo)} alt={m.fullName} loading="lazy" className="h-20 w-20 rounded-full border-4 sm:h-28 sm:w-28 border-brand-100 object-cover" />
                  ) : <Avatar name={m.fullName} size="h-20 w-20 sm:h-28 sm:w-28" text="text-2xl sm:text-3xl" />}
                  <h3 className="mt-3 break-words text-sm font-semibold sm:mt-4 sm:text-lg text-brand-900">{m.fullName}</h3>
                  <p className="mt-0.5 text-sm font-medium text-brand-600">{field(m, 'designation')}</p>
                  {field(m, 'bio') && <p className="mt-2 flex-1 text-xs leading-relaxed sm:mt-3 sm:text-sm text-gray-600">{field(m, 'bio')}</p>}
                  {(m.phone || m.email) && (
                    <div className="mt-4 flex gap-2">
                      {m.phone && <a href={`tel:${m.phone}`} aria-label={t('members.call')} className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-100 text-brand-800 hover:bg-brand-200"><Phone className="h-4 w-4" /></a>}
                      {m.email && <a href={`mailto:${m.email}`} aria-label={t('members.mail')} className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-100 text-brand-800 hover:bg-brand-200"><Mail className="h-4 w-4" /></a>}
                    </div>
                  )}
                </motion.article>
              </Reveal>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
