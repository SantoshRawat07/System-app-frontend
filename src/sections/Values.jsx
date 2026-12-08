import { motion } from 'framer-motion';
import { useLang } from '../context/LangContext';
import { useContent } from '../context/ContentContext';
import { Reveal, SectionHeading } from '../components/ui';
import { getIcon } from '../utils/icons';

export default function Values() {
  const { pick } = useLang();
  const { content } = useContent();
  const s = content.valuesSection;
  return (
    <section id="values" className="section bg-white">
      <div className="container-x">
        <SectionHeading title={pick(s.title)} subtitle={pick(s.subtitle)} />
        <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3">
          {content.values.map((v, i) => {
            const Icon = getIcon(v.icon);
            return (
              <Reveal key={v.key || i} delay={(i % 3) * 0.07}>
                <motion.div whileHover={{ y: -5 }} transition={{ type: 'spring', stiffness: 300, damping: 22 }}
                  className="group card flex h-full flex-col items-center p-4 text-center sm:items-start sm:p-7 sm:text-left transition-colors hover:border-brand-300">
                  <span className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl sm:mb-5 sm:h-14 sm:w-14 sm:rounded-2xl bg-brand-100 text-brand-700 transition-colors group-hover:bg-brand-800 group-hover:text-brand-200"><Icon className="h-6 w-6 sm:h-7 sm:w-7" /></span>
                  <h3 className="text-base font-semibold text-brand-900 sm:text-xl">{pick(v.title)}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-gray-600 sm:mt-2 sm:text-base">{pick(v.description)}</p>
                </motion.div>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
