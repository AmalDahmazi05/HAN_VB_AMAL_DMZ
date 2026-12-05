import { KineticTitle } from './KineticTitle';
import { Reveal } from './Reveal';
import { cn } from '@/lib/utils';
import type { ReactNode } from 'react';

/** En-tête de section standard : sur-titre « dossard » + titre cinétique + intro. */
export function SectionHeading({ eyebrow, title, intro, className, light, align = 'start', id }: { eyebrow: string; title: string; intro?: ReactNode; className?: string; light?: boolean; align?: 'start' | 'center'; id?: string }) {
  return (
    <div className={cn('mb-12 max-w-3xl md:mb-16', align === 'center' && 'mx-auto text-center', className)}>
      <Reveal>
        <span className={cn('eyebrow', light && 'border-white/25 bg-white/10 text-white')}>
          <span className="crescent-dot" aria-hidden />
          {eyebrow}
        </span>
      </Reveal>
      <KineticTitle text={title} className={cn('mt-5', light && 'text-white')} highlight={[title.split(' ').length - 1]} />
      {id && <span id={id} className="sr-only" />}
      {intro && (
        <Reveal delay={0.15}>
          <p className={cn('mt-6 text-lg leading-relaxed text-muted-foreground', light && 'text-white/75')}>{intro}</p>
        </Reveal>
      )}
    </div>
  );
}
