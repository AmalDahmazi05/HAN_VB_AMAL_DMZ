import { cn } from '@/lib/utils';

/**
 * Le CROISSANT du logo : élément graphique récurrent.
 * Dessiné comme un anneau dont on retire un disque décalé.
 */
export function Crescent({ className, stroke, strokeWidth = 0 }: { className?: string; stroke?: string; strokeWidth?: number }) {
  return (
    <svg viewBox="0 0 100 100" className={cn('pointer-events-none', className)} aria-hidden>
      <defs>
        <mask id="hn-crescent-mask">
          <rect width="100" height="100" fill="#fff" />
          <circle cx="62" cy="44" r="38" fill="#000" />
        </mask>
      </defs>
      <circle cx="50" cy="50" r="46" fill="currentColor" mask="url(#hn-crescent-mask)" stroke={stroke} strokeWidth={strokeWidth} />
    </svg>
  );
}

/** Arc fin (contour de croissant) pour les ornements. */
export function CrescentArc({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 200" fill="none" className={cn('pointer-events-none', className)} aria-hidden>
      <path d="M150 30a90 90 0 1 0 0 140 76 76 0 1 1 0-140z" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}
