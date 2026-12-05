import { Crescent } from './Crescent';
import { useI18n } from '@/i18n';
import { cn } from '@/lib/utils';

/** Bandeau de slogans en défilement infini (pause au survol, figé si reduced-motion). */
export function Marquee({ items, className, tone = 'vivid' }: { items: string[]; className?: string; tone?: 'vivid' | 'dark' | 'outline' }) {
  const { dir } = useI18n();
  const row = [...items, ...items];
  return (
    <div
      className={cn(
        'group relative flex overflow-hidden border-y py-4 md:py-6',
        tone === 'vivid' && 'border-transparent bg-hn-vivid text-hn-ink',
        tone === 'dark' && 'border-white/10 bg-hn-ink text-white',
        tone === 'outline' && 'border-border bg-transparent text-foreground',
        className,
      )}
      aria-label={items.join(' · ')}
      role="marquee"
    >
      <div className={cn('flex shrink-0 items-center gap-8 pe-8 group-hover:[animation-play-state:paused] md:gap-12 md:pe-12', dir === 'rtl' ? 'animate-marquee-rtl' : 'animate-marquee')} aria-hidden>
        {row.concat(row).map((s, i) => (
          <span key={i} className="flex items-center gap-8 whitespace-nowrap font-display text-3xl md:gap-12 md:text-5xl">
            {s}
            <Crescent className="h-7 w-7 md:h-9 md:w-9" />
          </span>
        ))}
      </div>
    </div>
  );
}
