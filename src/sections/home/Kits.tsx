import { useI18n } from '@/i18n';
import { Link } from 'react-router-dom';
import { Shirt } from 'lucide-react';
import { kitOrdering, kits } from '@/config/club';
import { Button } from '@/components/ui/button';
import { Magnetic } from '@/components/brand/Magnetic';
import { SectionHeading } from '@/components/brand/SectionHeading';
import { Reveal } from '@/components/brand/Reveal';
import { ResponsiveImage } from '@/components/brand/ResponsiveImage';
import { TiltCard } from '@/components/brand/TiltCard';
import { Crescent } from '@/components/brand/Crescent';
import { cn } from '@/lib/utils';

/** Les tenues : deux cartes côte à côte, inclinaison 3D et halo vert au survol. */
export function Kits() {
  const { t, pick } = useI18n();
  return (
    <section id="tenues" aria-label={t('home.kits.title')} className="section relative overflow-hidden">
      <div className="net-mesh absolute inset-0 text-primary/[0.05]" aria-hidden />
      <div className="container relative">
        <SectionHeading eyebrow={t('home.kits.eyebrow')} title={t('home.kits.title')} intro={t('home.kits.subtitle')} align="center" />
        <div className="mx-auto grid max-w-4xl grid-cols-2 gap-3 sm:gap-6 md:gap-10">
          {kits.map((k, i) => (
            <Reveal key={k.key} delay={i * 0.12}>
              <TiltCard max={12} className="h-full">
                <figure className="relative h-full">
                  {/* Halo vert au survol */}
                  <div aria-hidden className="absolute -inset-4 rounded-[3rem] bg-hn-vivid/0 blur-2xl transition duration-500 group-hover:bg-hn-vivid/45" />
                  <div className={cn('relative overflow-hidden rounded-4xl p-3 pt-6 shadow-float ring-1 sm:rounded-5xl sm:p-6 sm:pt-10', k.tone === 'white' ? 'grad-white-green ring-black/5' : 'grad-black-green ring-white/10')}>
                    <Crescent className={cn('absolute -end-10 top-6 h-40 w-40', k.tone === 'white' ? 'text-hn-deep/10' : 'text-white/10')} />
                    <span aria-hidden className={cn('absolute start-4 top-2 font-display text-6xl sm:text-8xl', k.tone === 'white' ? 'text-hn-deep/15' : 'text-white/15')} style={{ fontFamily: '"Big Shoulders Display", sans-serif' }}>
                      {k.tone === 'white' ? '22' : '06'}
                    </span>
                    <ResponsiveImage
                      name={k.image}
                      alt={`${pick(k.label)} – ${pick(k.desc)}`}
                      sizes="(min-width: 768px) 400px, 45vw"
                      maxWidth={960}
                      fallback="png"
                      className="relative block"
                      imgClassName="!h-auto mx-auto max-h-[520px] w-auto object-contain drop-shadow-[0_30px_30px_rgba(0,0,0,.35)] transition-transform duration-700 group-hover:scale-105 [transform:translateZ(40px)]"
                    />
                  </div>
                  <figcaption className="mt-4 text-center">
                    <p className="font-display text-2xl sm:text-4xl">{pick(k.label)}</p>
                    <p className="text-sm text-muted-foreground">{pick(k.desc)}</p>
                    {kitOrdering.enabled && (
                      <Magnetic className="mt-4 inline-block">
                        <Button asChild variant={k.tone === 'white' ? 'default' : 'vivid'}>
                          <Link to={`/commander-une-tenue?modele=${k.key}`} aria-label={`${t('kitOrders.orderShort')} – ${pick(k.label)}`}>
                            <Shirt /> {t('kitOrders.orderShort')}
                          </Link>
                        </Button>
                      </Magnetic>
                    )}
                  </figcaption>
                </figure>
              </TiltCard>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
