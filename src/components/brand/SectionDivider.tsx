import { cn } from '@/lib/utils';

/**
 * LA COUPE : séparateurs de section inspirés des découpes du maillot
 * (diagonale du flanc et courbe du short). `fill` = couleur de la section suivante.
 */
export function SectionDivider({ variant = 'diagonal', className, flip }: { variant?: 'diagonal' | 'curve' | 'stripe'; className?: string; flip?: boolean }) {
  return (
    <div aria-hidden className={cn('pointer-events-none relative z-10 -mb-px h-16 w-full md:h-24', flip && 'rotate-180', className)}>
      <svg viewBox="0 0 1440 120" preserveAspectRatio="none" className="h-full w-full flip-rtl">
        {variant === 'diagonal' && <path d="M0 120L1440 0V120H0Z" fill="currentColor" />}
        {variant === 'curve' && <path d="M0 120V60C240 10 480 0 720 30s480 80 720 20v70H0Z" fill="currentColor" />}
        {variant === 'stripe' && (
          <>
            <path d="M0 120L1440 20V120H0Z" fill="currentColor" />
            <path d="M0 96L1440 0" stroke="#1FA35C" strokeWidth="5" />
            <path d="M0 108L1440 12" stroke="#ffffff" strokeOpacity=".7" strokeWidth="2" />
          </>
        )}
      </svg>
    </div>
  );
}
