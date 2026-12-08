import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { useI18n } from '@/i18n';
import { ageRangeLabel, homeCats } from '@/config/club';
import { SectionHeading } from '@/components/brand/SectionHeading';
import { RevealLi } from '@/components/brand/Reveal';
import { ResponsiveImage } from '@/components/brand/ResponsiveImage';
import { TiltCard } from '@/components/brand/TiltCard';
import { Crescent } from '@/components/brand/Crescent';
import { cn } from '@/lib/utils';

/** Vitrine des catégories (liste « homeCats » de la config, indépendante de l'inscription). */
export function Categories() {
  const { t, pick, locale } = useI18n();
  return (
    <section id="categories" aria-label={t('home.categories.title')} className="section overflow-hidden">
      <div className="container">
        <SectionHeading eyebrow={t('home.categories.eyebrow')} title={t('home.categories.title')} />
      </div>
      {/* Mobile : carrousel horizontal à ancrage ; desktop : grille asymétrique */}
      <ul className="no-scrollbar container flex snap-x snap-mandatory gap-4 overflow-x-auto pb-6 md:grid md:grid-cols-6 md:overflow-visible">
        {homeCats.map((c, i) => (
          <RevealLi key={c.key} delay={i * 0.06} className={cn('w-[78vw] shrink-0 snap-center sm:w-[56vw] md:w-auto', i < 2 ? 'md:col-span-3' : 'md:col-span-2')}>
              <TiltCard max={7} className="h-full">
                <Link
                  to="/inscription"
                  className={cn(
                    'relative flex h-[420px] flex-col justify-end overflow-hidden rounded-5xl p-7 shadow-float',
                    i < 2 && 'md:h-[460px]',
                    c.tone === 'white' ? 'text-hn-ink' : 'text-white',
                  )}
                >
                  <ResponsiveImage name={c.image} alt="" sizes="(min-width: 768px) 40vw, 80vw" className="absolute inset-0" imgClassName="transition-transform duration-700 group-hover:scale-110" />
                  {/* Dégradé façon maillot : blanc→vert ou noir→vert */}
                  <div className={cn('absolute inset-0', c.tone === 'white' ? 'bg-gradient-to-t from-white via-white/85 to-hn-vivid/30' : 'bg-gradient-to-t from-hn-ink via-hn-ink/80 to-hn-vivid/40')} />
                  <Crescent className={cn('absolute -end-8 -top-8 h-40 w-40', c.tone === 'white' ? 'text-hn-deep/15' : 'text-hn-vivid/25')} />
                  <span aria-hidden className={cn('absolute end-6 top-4 font-display text-[7rem] leading-none', c.tone === 'white' ? 'text-hn-deep/20' : 'text-white/15')} style={{ fontFamily: '"Big Shoulders Display", sans-serif' }}>
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <div className="relative">
                    <span className={cn('mb-3 block h-1.5 w-12 rounded-full', c.tone === 'white' ? 'bg-hn-deep' : 'bg-hn-vivid')} aria-hidden />
                    <span className={cn('mb-3 inline-block rounded-full px-3 py-1 text-xs font-bold tracking-wide', c.tone === 'white' ? 'bg-hn-deep/10 text-hn-deep' : 'bg-white/15 text-white backdrop-blur-sm')}>
                      {ageRangeLabel(c.category, locale)}
                    </span>
                    <h3 className="font-display text-5xl leading-[0.9]">{pick(c.label)}</h3>
                    <p className={cn('mt-3 text-sm font-medium', c.tone === 'white' ? 'text-hn-ink/75' : 'text-white/80')}>{pick(c.tagline)}</p>
                    <span className={cn('mt-5 inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-bold transition group-hover:gap-3', c.tone === 'white' ? 'bg-hn-deep text-white' : 'bg-hn-vivid text-hn-ink')}>
                      {t('home.categories.join')}
                      <ArrowUpRight className="h-4 w-4 flip-rtl" />
                    </span>
                  </div>
                </Link>
              </TiltCard>
          </RevealLi>
        ))}
      </ul>
    </section>
  );
}
