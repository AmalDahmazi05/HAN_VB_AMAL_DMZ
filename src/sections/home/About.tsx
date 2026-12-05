import { Award, Quote } from 'lucide-react';
import { useI18n } from '@/i18n';
import { club, isSet, presentation } from '@/config/club';
import { SectionHeading } from '@/components/brand/SectionHeading';
import { Reveal } from '@/components/brand/Reveal';
import { ResponsiveImage } from '@/components/brand/ResponsiveImage';
import { Crescent, CrescentArc } from '@/components/brand/Crescent';
import { TiltCard } from '@/components/brand/TiltCard';

/** Présentation du club en bento grid : texte, photo, président, valeurs, palmarès. */
export function About() {
  const { t, pick } = useI18n();
  const p = presentation.president;
  const hasPresident = isSet(p.name);
  return (
    <section id="club" aria-labelledby="club-title" className="section zellige-bg relative overflow-hidden">
      <div className="zellige pointer-events-none absolute inset-0 opacity-[0.035]" aria-hidden />
      <CrescentArc className="absolute -start-40 top-10 h-[34rem] w-[34rem] text-accent/20" />
      <div className="container relative">
        <SectionHeading eyebrow={t('home.about.eyebrow')} title={t('home.about.title')} />
        <h2 id="club-title" className="sr-only">{t('home.about.title')}</h2>

        <div className="grid auto-rows-[minmax(0,auto)] gap-4 md:grid-cols-6 md:gap-5">
          {/* Texte de présentation */}
          <Reveal className="relative overflow-hidden rounded-5xl bg-card p-8 shadow-sm ring-1 ring-border md:col-span-4 md:p-12">
            <span aria-hidden className="absolute -end-4 -top-10 font-display text-[11rem] leading-none text-accent/10" style={{ fontFamily: '"Big Shoulders Display", sans-serif' }}>
              {club.foundedYear}
            </span>
            <p className="relative text-xl font-medium leading-relaxed md:text-2xl md:leading-relaxed">{pick(presentation.text)}</p>
            <div className="relative mt-8">
              <h3 className="mb-3 text-xs font-bold uppercase tracking-[0.2em] text-muted-foreground">{t('home.about.values')}</h3>
              <ul className="flex flex-wrap gap-2">
                {presentation.values.map((v) => (
                  <li key={v.fr} className="flex items-center gap-2 rounded-full bg-secondary px-4 py-2 text-sm font-bold text-secondary-foreground">
                    <span className="crescent-dot" aria-hidden />
                    {pick(v)}
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>

          {/* Photo d'équipe masquée en croissant */}
          <Reveal delay={0.1} className="relative min-h-[320px] overflow-hidden rounded-5xl md:col-span-2 md:row-span-2">
            <ResponsiveImage name="galerie-3" alt={pick({ fr: 'Équipe féminine du club', ar: 'فريق الإناث بالنادي' })} sizes="(min-width: 768px) 33vw, 100vw" className="absolute inset-0" />
            <div className="absolute inset-0 bg-gradient-to-t from-hn-deep via-hn-deep/20 to-transparent" />
            <Crescent className="absolute -bottom-10 -end-10 h-48 w-48 text-hn-vivid/70" />
            <p className="absolute bottom-6 start-6 font-display text-4xl text-white">{pick(club.slogan)}</p>
          </Reveal>

          {/* Président */}
          <Reveal delay={0.15} className="md:col-span-2">
            <TiltCard className="h-full">
              <div className="section-deep h-full rounded-5xl p-8">
                <Quote className="h-10 w-10 text-hn-vivid" aria-hidden />
                <h3 className="mt-4 text-xs font-bold uppercase tracking-[0.2em] text-white/60">{t('home.about.president')}</h3>
                {hasPresident ? (
                  <div className="mt-4 flex items-center gap-4">
                    {isSet(p.photo) && <img src={p.photo} alt="" loading="lazy" className="h-16 w-16 rounded-full object-cover ring-2 ring-hn-vivid" />}
                    <div>
                      <p className="text-2xl font-bold">{p.name}</p>
                      {isSet(p.quote.fr) && <p className="mt-2 text-white/75">« {pick(p.quote)} »</p>}
                    </div>
                  </div>
                ) : (
                  <p className="mt-4 text-lg text-white/80">{pick(club.name)}</p>
                )}
              </div>
            </TiltCard>
          </Reveal>

          {/* Palmarès */}
          <Reveal delay={0.2} className="relative overflow-hidden rounded-5xl bg-hn-vivid p-8 text-hn-ink md:col-span-2">
            <Award className="h-10 w-10" aria-hidden />
            <h3 className="mt-4 text-xs font-bold uppercase tracking-[0.2em] text-hn-ink/70">{t('home.about.honours')}</h3>
            {presentation.honours.length > 0 ? (
              <ul className="mt-4 space-y-3">
                {presentation.honours.map((h) => (
                  <li key={h.year + h.title.fr} className="flex items-baseline gap-3">
                    <span className="font-display text-2xl">{h.year}</span>
                    <span className="font-semibold">{pick(h.title)}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-4 text-lg font-semibold leading-snug">{t('home.about.honoursEmpty')}</p>
            )}
          </Reveal>
        </div>
      </div>
    </section>
  );
}
