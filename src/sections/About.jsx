import { Compass, Handshake, Target, Wheat } from 'lucide-react';
import { useLang } from '../context/LangContext';
import { useContent } from '../context/ContentContext';
import { Reveal, SectionHeading } from '../components/ui';
import { assetUrl } from '../services/api';
import { getIcon, objectiveIcon } from '../utils/icons';

export default function About() {
  const { pick } = useLang();
  const { content } = useContent();
  const a = content.about, L = a.labels;
  return (
    <section id="about" className="section bg-white">
      <div className="container-x">
        <SectionHeading title={pick(a.title)} />
        <div className="grid gap-6 lg:grid-cols-2 lg:gap-14">
          <Reveal className="lg:h-full">
            {a.image ? (
              <img src={assetUrl(a.image)} alt="" loading="lazy" className="aspect-[16/9] w-full rounded-3xl object-cover shadow-lift sm:rounded-[2rem] lg:aspect-auto lg:h-full" />
            ) : (
              <div className="relative flex aspect-[16/9] items-center justify-center overflow-hidden rounded-3xl sm:rounded-[2rem] bg-brand-100 lg:aspect-auto lg:h-full">
                <Wheat aria-hidden className="absolute -left-8 -top-8 h-56 w-56 -rotate-12 text-brand-200" strokeWidth={1} />
                <Wheat aria-hidden className="absolute -bottom-12 -right-6 h-64 w-64 rotate-12 text-brand-200" strokeWidth={1} />
                <div className="relative flex h-24 w-24 items-center justify-center rounded-3xl bg-brand-800 text-brand-300 shadow-lift"><Handshake className="h-12 w-12" strokeWidth={1.5} /></div>
              </div>
            )}
          </Reveal>
          <Reveal delay={0.1}>
            <h3 className="text-xl font-bold leading-snug text-brand-900 sm:text-2xl md:text-3xl">{pick(L.background)}</h3>
            <p className="mt-4 whitespace-pre-line text-justify leading-loose text-gray-700">{pick(a.background)}</p>
          </Reveal>
        </div>
        <Reveal className="mt-10 grid gap-5 md:grid-cols-3">
          <div className="card flex gap-4 p-4 transition hover:-translate-y-0.5 hover:shadow-lift md:block md:p-6">
            <span className="flex h-10 w-10 shrink-0 items-center md:mb-3 justify-center rounded-xl bg-brand-100 text-brand-700"><Target className="h-5 w-5" /></span>
            <div><h3 className="font-semibold text-brand-900">{pick(L.mission)}</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-gray-600">{pick(a.mission)}</p></div>
          </div>
          <div className="card flex gap-4 p-4 transition hover:-translate-y-0.5 hover:shadow-lift md:block md:p-6">
            <span className="flex h-10 w-10 shrink-0 items-center md:mb-3 justify-center rounded-xl bg-brand-100 text-brand-700"><Compass className="h-5 w-5" /></span>
            <div><h3 className="font-semibold text-brand-900">{pick(L.vision)}</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-gray-600">{pick(a.vision)}</p></div>
          </div>
          <div className="card flex gap-4 p-4 transition hover:-translate-y-0.5 hover:shadow-lift md:block md:p-6">
            <span className="flex h-10 w-10 shrink-0 items-center md:mb-3 justify-center rounded-xl bg-brand-100 text-brand-700"><Handshake className="h-5 w-5" /></span>
            <div><h3 className="font-semibold text-brand-900">{pick(L.commitment)}</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-gray-600">{pick(a.commitment)}</p></div>
          </div>
        </Reveal>
        {a.objectives?.length > 0 && (
          <div className="mt-12 md:mt-16">
            <Reveal className="mb-6 text-center md:mb-8">
              <h3 className="text-xl font-bold text-brand-900 sm:text-2xl md:text-3xl">{pick(L.objectives)}</h3>
              <div className="mx-auto mt-3 h-1 w-14 rounded-full bg-brand-400" />
            </Reveal>
            <ol className="flex flex-wrap justify-center gap-3 sm:gap-5">
              {a.objectives.map((o, i) => {
                const Icon = getIcon(objectiveIcon(o, i));
                return (
                  <li key={i} className="flex w-full sm:w-[calc(50%-0.625rem)] lg:w-[calc(33.333%-0.834rem)]">
                    <Reveal delay={(i % 3) * 0.07} className="flex w-full">
                      <div className="group card relative flex w-full gap-4 overflow-hidden p-4 transition sm:block sm:p-6 hover:-translate-y-1 hover:border-brand-300 hover:shadow-lift">
                        <span aria-hidden className="absolute right-3 top-1 text-3xl sm:right-5 sm:top-3 sm:text-5xl font-bold text-brand-100">{i + 1}</span>
                        <span className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl sm:mb-4 sm:h-12 sm:w-12 sm:rounded-2xl bg-brand-100 text-brand-700 transition-colors group-hover:bg-brand-800 group-hover:text-brand-200"><Icon className="h-6 w-6" /></span>
                        <p className="relative pt-3 text-sm leading-relaxed text-gray-700 sm:pt-0 sm:text-base">{pick(o)}</p>
                      </div>
                    </Reveal>
                  </li>
                );
              })}
            </ol>
          </div>
        )}
      </div>
    </section>
  );
}
