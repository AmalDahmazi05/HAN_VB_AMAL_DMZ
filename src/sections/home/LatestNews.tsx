import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CalendarDays, Pin } from 'lucide-react';
import { useI18n } from '@/i18n';
import { fallbackAnnouncements } from '@/config/club';
import { SectionHeading } from '@/components/brand/SectionHeading';
import { RevealLi } from '@/components/brand/Reveal';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { usePublicAnnouncements } from '@/hooks/useAnnouncements';
import { publicUrl, BUCKETS } from '@/lib/supabase';
import { cn } from '@/lib/utils';

type Item = { id: string; title: string; body: string; date: string; important: boolean; pinned: boolean; image?: string };

export function LatestNews() {
  const { t, pick, fmtDate } = useI18n();
  const { data, isLoading } = usePublicAnnouncements(3);
  const [open, setOpen] = useState<Item | null>(null);

  const items: Item[] =
    data && data.length > 0
      ? data.map((a) => ({
          id: a.id,
          title: pick({ fr: a.title_fr, ar: a.title_ar }),
          body: pick({ fr: a.body_fr, ar: a.body_ar }),
          date: a.published_at,
          important: a.important,
          pinned: a.pinned,
          image: a.image_path ? publicUrl(BUCKETS.announcements, a.image_path) : undefined,
        }))
      : fallbackAnnouncements.map((a) => ({ id: a.id, title: pick(a.title), body: pick(a.body), date: a.date, important: a.important, pinned: false }));

  return (
    <section id="annonces" aria-label={t('home.news.title')} className="section bg-secondary/40">
      <div className="container">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <SectionHeading eyebrow={t('home.news.eyebrow')} title={t('home.news.title')} className="mb-10" />
          <Link to="/annonces" className="mb-12 inline-flex items-center gap-2 font-bold text-primary dark:text-accent">
            {t('home.news.all')} <ArrowRight className="h-4 w-4 flip-rtl" />
          </Link>
        </div>
        {isLoading ? (
          <div className="grid gap-5 md:grid-cols-3">
            {[0, 1, 2].map((i) => <Skeleton key={i} className="h-72 rounded-5xl" />)}
          </div>
        ) : (
          <ul className="grid gap-5 md:grid-cols-3">
            {items.map((a, i) => (
              <RevealLi key={a.id} delay={i * 0.08} className={cn(i === 0 && items.length === 3 && 'md:row-span-1')}>
                <article className={cn('group relative flex h-full flex-col overflow-hidden rounded-5xl border bg-card shadow-sm transition duration-300 hover:-translate-y-1.5 hover:shadow-glow', a.important && 'ring-2 ring-red-500/40')}>
                  {a.image ? (
                    <button type="button" onClick={() => setOpen(a)} className="block" aria-label={`${t('home.news.readMore')} : ${a.title}`}>
                      <img src={a.image} alt="" loading="lazy" className="h-44 w-full object-cover object-top" />
                    </button>
                  ) : (
                    <div aria-hidden className="relative h-3 bg-gradient-to-r from-hn-deep via-hn-vivid to-hn-deep" />
                  )}
                  <div className="flex flex-1 flex-col p-7">
                    <div className="mb-4 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      <CalendarDays className="h-4 w-4" aria-hidden />
                      <time dateTime={a.date}>{fmtDate(a.date)}</time>
                      {a.important && <Badge variant="important">{t('home.news.important')}</Badge>}
                      {a.pinned && (
                        <Badge variant="secondary">
                          <Pin className="h-3 w-3" /> {t('home.news.pinned')}
                        </Badge>
                      )}
                    </div>
                    <h3 className="text-xl font-bold leading-snug">{a.title}</h3>
                    <p className="mt-3 line-clamp-4 whitespace-pre-line text-muted-foreground">{a.body}</p>
                    <Button variant="link" className="mt-auto self-start px-0 pt-4" onClick={() => setOpen(a)}>
                      {t('home.news.readMore')} <ArrowRight className="h-4 w-4 flip-rtl" />
                    </Button>
                  </div>
                </article>
              </RevealLi>
            ))}
          </ul>
        )}
      </div>
      <Dialog open={!!open} onOpenChange={(o) => !o && setOpen(null)}>
        <DialogContent wide className="max-h-[90vh] overflow-y-auto">
          {open && (
            <>
              <DialogHeader>
                <p className="text-xs text-muted-foreground"><time dateTime={open.date}>{fmtDate(open.date)}</time></p>
                <DialogTitle>{open.title}</DialogTitle>
              </DialogHeader>
              {open.image && <img src={open.image} alt={open.title} className="mx-auto max-h-[70vh] w-auto rounded-3xl object-contain" />}
              <p className="mt-4 whitespace-pre-line text-muted-foreground">{open.body}</p>
            </>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}
