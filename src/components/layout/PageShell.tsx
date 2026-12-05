import type { ReactNode } from 'react';
import { Crescent } from '@/components/brand/Crescent';
import { CourtLines } from '@/components/brand/CourtLines';
import { cn } from '@/lib/utils';

/** Gabarit des pages intérieures : bandeau vert foncé + titre XXL + contenu. */
export function PageShell({ eyebrow, title, subtitle, actions, children, className, wide }: { eyebrow?: string; title: string; subtitle?: ReactNode; actions?: ReactNode; children: ReactNode; className?: string; wide?: boolean }) {
  return (
    <>
      <section className="section-deep grain pb-16 pt-[calc(var(--header-h)+2.5rem)] md:pb-20">
        <CourtLines className="absolute inset-0 h-full w-full opacity-60" />
        <Crescent className="absolute -end-16 -top-10 h-72 w-72 text-hn-vivid/15" />
        <div className={cn('container relative flex flex-col gap-6 md:flex-row md:items-end md:justify-between', wide && 'max-w-none')}>
          <div>
            {eyebrow && <span className="eyebrow border-white/25 bg-white/10 text-white">{eyebrow}</span>}
            <h1 className="mt-4 font-display text-5xl leading-[0.9] md:text-7xl">{title}</h1>
            {subtitle && <p className="mt-4 max-w-2xl text-white/75">{subtitle}</p>}
          </div>
          {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
        </div>
      </section>
      <div className={cn('container relative -mt-8 pb-20', className)}>{children}</div>
    </>
  );
}
