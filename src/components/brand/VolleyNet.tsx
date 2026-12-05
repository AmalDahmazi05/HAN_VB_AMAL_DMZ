import { motion } from 'framer-motion';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { cn } from '@/lib/utils';

/**
 * Filet de volley vu de face, tendu horizontalement : bande blanche en haut,
 * maillage, câble en bas, antennes rayées et poteaux. Purement décoratif.
 */
export function VolleyNet({ className }: { className?: string }) {
  const reduced = useReducedMotion();
  return (
    <div aria-hidden className={cn('pointer-events-none', className)}>
    <motion.div
      className="h-full w-full"
      initial={reduced ? false : { scaleX: 0, opacity: 0 }}
      animate={{ scaleX: 1, opacity: 1 }}
      transition={{ duration: 1.1, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
    >
      <svg className="h-full w-full overflow-visible">
        <defs>
          <pattern id="vn-mesh" width="16" height="16" patternUnits="userSpaceOnUse">
            <path d="M16 0H0V16" fill="none" stroke="#fff" strokeOpacity=".32" strokeWidth="1.2" />
          </pattern>
          <pattern id="vn-antenna" width="8" height="20" patternUnits="userSpaceOnUse">
            <rect width="8" height="10" fill="#fff" />
            <rect y="10" width="8" height="10" fill="#e11d48" />
          </pattern>
          <linearGradient id="vn-fade" x1="0" x2="1">
            <stop offset="0" stopColor="#fff" stopOpacity="0" />
            <stop offset=".06" stopColor="#fff" />
            <stop offset=".94" stopColor="#fff" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
          <mask id="vn-mask"><rect width="100%" height="100%" fill="url(#vn-fade)" /></mask>
        </defs>
        <g mask="url(#vn-mask)">
          {/* maillage */}
          <rect x="0" y="0" width="100%" height="100%" fill="url(#vn-mesh)" />
          {/* bande supérieure */}
          <rect x="0" y="0" width="100%" height="12" fill="#fff" fillOpacity=".9" />
          <rect x="0" y="2" width="100%" height="2" fill="#14573A" fillOpacity=".35" />
          {/* câble inférieur */}
          <rect x="0" y="100%" width="100%" height="5" transform="translate(0 -5)" fill="#fff" fillOpacity=".75" />
        </g>
        {/* antennes au-dessus des lignes de côté */}
        {([['3%', 'sm:hidden'], ['97%', 'sm:hidden'], ['12%', 'max-sm:hidden'], ['88%', 'max-sm:hidden']] as const).map(([x, cls]) => (
          <g key={x} className={cls} transform="translate(-4 0)" fill="url(#vn-antenna)" opacity=".9">
            <rect x={x} y="-28" width="8" height="28" />
            <rect x={x} y="0" width="8" height="100%" />
          </g>
        ))}
      </svg>
    </motion.div>
    </div>
  );
}
