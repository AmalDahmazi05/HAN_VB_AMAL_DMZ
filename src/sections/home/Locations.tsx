import { Building2, MapPin, Navigation, ShieldCheck } from 'lucide-react';
import { useI18n } from '@/i18n';
import { locations } from '@/config/club';
import { SectionHeading } from '@/components/brand/SectionHeading';
import { RevealLi } from '@/components/brand/Reveal';
import { TiltCard } from '@/components/brand/TiltCard';
import { CourtLines } from '@/components/brand/CourtLines';

/** Lieux d'entraînement : 2 cartes, sans horaires (gérés dans le planning). */
export function Locations() {
  const { t, pick } = useI18n();
  return (
    <section id="lieux" aria-label={t('home.locations.title')} className="section">
      <div className="container">
        <SectionHeading eyebrow={t('home.locations.eyebrow')} title={t('home.locations.title')} intro={t('home.locations.note')} />
        <ul className="grid gap-5 md:grid-cols-2">
          {locations.map((l, i) => {
            const Icon = l.kind === 'indoor' ? Building2 : ShieldCheck;
            return (
              <RevealLi key={l.key} delay={i * 0.1}>
                <TiltCard max={6} className="h-full">
                  <article className="section-deep relative h-full overflow-hidden rounded-5xl p-8 md:p-10">
                    <CourtLines className="absolute inset-0 h-full w-full opacity-70" />
                    <div className="relative flex h-full flex-col">
                      <span className="grid h-14 w-14 place-items-center rounded-2xl bg-hn-vivid text-hn-ink shadow-glow">
                        <Icon className="h-7 w-7" aria-hidden />
                      </span>
                      <h3 className="mt-6 font-display text-4xl leading-none md:text-5xl">{pick(l.name)}</h3>
                      <p className="mt-3 flex items-center gap-2 text-white/70">
                        <MapPin className="h-4 w-4" aria-hidden /> {pick({ fr: 'Nador, Maroc', ar: 'الناظور، المغرب' })}
                      </p>
                      <a
                        href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(l.mapsQuery)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-8 inline-flex w-fit items-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-bold text-hn-deep transition hover:gap-3"
                      >
                        <Navigation className="h-4 w-4" aria-hidden />
                        {t('home.locations.map')}
                        <span className="sr-only">({t('common.newTab')})</span>
                      </a>
                    </div>
                  </article>
                </TiltCard>
              </RevealLi>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
