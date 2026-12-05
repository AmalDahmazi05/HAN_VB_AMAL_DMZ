import { useCallback, useEffect, useState } from 'react';
import useEmblaCarousel from 'embla-carousel-react';
import { useQuery } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight, Expand } from 'lucide-react';
import { useI18n } from '@/i18n';
import { defaultGallery } from '@/config/club';
import { SectionHeading } from '@/components/brand/SectionHeading';
import { ResponsiveImage } from '@/components/brand/ResponsiveImage';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { publicUrl, supabase, supabaseConfigured, BUCKETS } from '@/lib/supabase';
import type { GalleryPhoto } from '@/types/db';
import { cn } from '@/lib/utils';

type Slide = { key: string; alt: string; local?: string; url?: string };

/** Photos gérées depuis l'admin ; à défaut, photos fournies par le club. */
function useSlides(): Slide[] {
  const { pick } = useI18n();
  const { data } = useQuery({
    queryKey: ['gallery'],
    enabled: supabaseConfigured,
    queryFn: async () => {
      const { data, error } = await supabase.from('gallery_photos').select('*').is('deleted_at', null).order('sort_order').order('created_at', { ascending: false });
      if (error) throw error;
      return (data ?? []) as GalleryPhoto[];
    },
  });
  if (data && data.length > 0) {
    return data.map((p) => ({ key: p.id, alt: pick({ fr: p.caption_fr, ar: p.caption_ar }) || 'HANVB', url: publicUrl(BUCKETS.gallery, p.storage_path) }));
  }
  return defaultGallery.map((g) => ({ key: g.image, alt: pick(g.alt), local: g.image }));
}

function SlideImage({ s, sizes, priority, className }: { s: Slide; sizes: string; priority?: boolean; className?: string }) {
  if (s.local) return <ResponsiveImage name={s.local} alt={s.alt} sizes={sizes} priority={priority} className={cn('block h-full w-full', className)} />;
  return <img src={s.url} alt={s.alt} loading={priority ? 'eager' : 'lazy'} decoding="async" className={cn('h-full w-full object-cover', className)} />;
}

export function Gallery() {
  const { t, dir } = useI18n();
  const slides = useSlides();
  const [emblaRef, embla] = useEmblaCarousel({ loop: true, align: 'center', direction: dir });
  const [selected, setSelected] = useState(0);
  const [lightbox, setLightbox] = useState<number | null>(null);

  useEffect(() => {
    if (!embla) return;
    const fn = () => setSelected(embla.selectedScrollSnap());
    embla.on('select', fn);
    fn();
    return () => {
      embla.off('select', fn);
    };
  }, [embla]);
  useEffect(() => {
    embla?.reInit({ direction: dir });
  }, [dir, embla, slides.length]);

  const go = useCallback((d: 1 | -1) => setLightbox((i) => (i === null ? i : (i + d + slides.length) % slides.length)), [slides.length]);
  useEffect(() => {
    if (lightbox === null) return;
    const fn = (e: KeyboardEvent) => {
      const next = dir === 'rtl' ? 'ArrowLeft' : 'ArrowRight';
      const prev = dir === 'rtl' ? 'ArrowRight' : 'ArrowLeft';
      if (e.key === next) go(1);
      if (e.key === prev) go(-1);
    };
    window.addEventListener('keydown', fn);
    return () => window.removeEventListener('keydown', fn);
  }, [lightbox, go, dir]);

  return (
    <section id="galerie" aria-label={t('home.gallery.title')} className="section overflow-hidden bg-secondary/50">
      <div className="container">
        <div className="flex items-end justify-between gap-4">
          <SectionHeading eyebrow={t('home.gallery.eyebrow')} title={t('home.gallery.title')} className="mb-10" />
          <div className="mb-12 hidden gap-2 sm:flex">
            <button type="button" onClick={() => embla?.scrollPrev()} aria-label={t('home.gallery.prev')} className="grid h-12 w-12 place-items-center rounded-full border-2 border-primary/20 transition hover:bg-primary hover:text-primary-foreground">
              <ChevronLeft className="flip-rtl" />
            </button>
            <button type="button" onClick={() => embla?.scrollNext()} aria-label={t('home.gallery.next')} className="grid h-12 w-12 place-items-center rounded-full border-2 border-primary/20 transition hover:bg-primary hover:text-primary-foreground">
              <ChevronRight className="flip-rtl" />
            </button>
          </div>
        </div>
      </div>

      <div className="overflow-hidden" ref={emblaRef} aria-roledescription="carousel">
        <div className="flex touch-pan-y">
          {slides.map((s, i) => (
            <div key={s.key} className="min-w-0 shrink-0 grow-0 basis-[86%] px-2 sm:basis-[62%] lg:basis-[48%]" aria-roledescription="slide" aria-label={t('home.gallery.counter', { index: i + 1, total: slides.length })}>
              <button
                type="button"
                onClick={() => setLightbox(i)}
                className={cn('group relative block aspect-[4/3] w-full overflow-hidden rounded-5xl shadow-float transition duration-500', i === selected ? 'scale-100 opacity-100' : 'scale-[0.92] opacity-60')}
              >
                <SlideImage s={s} sizes="(min-width: 1024px) 48vw, 86vw" className="transition-transform duration-700 group-hover:scale-105" />
                <span className="absolute inset-0 bg-gradient-to-t from-hn-ink/70 via-transparent to-transparent" />
                <span className="absolute bottom-5 start-5 end-16 text-start text-sm font-semibold text-white">{s.alt}</span>
                <span className="absolute bottom-4 end-4 grid h-11 w-11 place-items-center rounded-full bg-white/90 text-hn-deep transition group-hover:scale-110">
                  <Expand className="h-5 w-5" aria-hidden />
                  <span className="sr-only">{t('home.gallery.open')}</span>
                </span>
              </button>
            </div>
          ))}
        </div>
      </div>
      <div className="mt-6 flex justify-center gap-2" role="tablist">
        {slides.map((s, i) => (
          <button key={s.key} type="button" role="tab" aria-selected={i === selected} aria-label={t('home.gallery.counter', { index: i + 1, total: slides.length })} onClick={() => embla?.scrollTo(i)} className={cn('h-2.5 rounded-full transition-all', i === selected ? 'w-8 bg-accent' : 'w-2.5 bg-primary/25')} />
        ))}
      </div>

      {/* Lightbox */}
      <Dialog open={lightbox !== null} onOpenChange={(o) => !o && setLightbox(null)}>
        <DialogContent wide bare className="!max-w-6xl">
          {lightbox !== null && (
            <figure className="relative">
              <DialogTitle className="sr-only">{slides[lightbox].alt}</DialogTitle>
              <div className="max-h-[80dvh] overflow-hidden rounded-4xl bg-hn-ink">
                <SlideImage s={slides[lightbox]} sizes="100vw" priority className="max-h-[80dvh] object-contain" />
              </div>
              <figcaption className="mt-3 flex items-center justify-between gap-4 rounded-full bg-card/90 px-4 py-2 text-sm">
                <span>{slides[lightbox].alt}</span>
                <span className="tabular-nums text-muted-foreground">{t('home.gallery.counter', { index: lightbox + 1, total: slides.length })}</span>
              </figcaption>
              <button type="button" onClick={() => go(-1)} aria-label={t('home.gallery.prev')} className="absolute start-3 top-1/2 grid h-12 w-12 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-hn-deep shadow-lg">
                <ChevronLeft className="flip-rtl" />
              </button>
              <button type="button" onClick={() => go(1)} aria-label={t('home.gallery.next')} className="absolute end-3 top-1/2 grid h-12 w-12 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-hn-deep shadow-lg">
                <ChevronRight className="flip-rtl" />
              </button>
            </figure>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}
