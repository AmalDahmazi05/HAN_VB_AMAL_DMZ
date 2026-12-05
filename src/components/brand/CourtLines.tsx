import { motion, useScroll, useSpring, useTransform } from 'framer-motion';
import { useRef, type RefObject } from 'react';
import { cn } from '@/lib/utils';
import { useReducedMotion } from '@/hooks/useReducedMotion';

/**
 * LA LIGNE : un terrain de volley vu de dessus dont les lignes se tracent
 * au fil du scroll de la section parente. Purement décoratif.
 */
export function CourtLines({ className, tone = 'light' }: { className?: string; tone?: 'light' | 'dark' }) {
  const ref = useRef<SVGSVGElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref as unknown as RefObject<HTMLElement>, offset: ['start end', 'end start'] });
  const raw = useTransform(scrollYProgress, [0.05, 0.6], [0, 1]);
  const progress = useSpring(raw, { stiffness: 80, damping: 25 });
  const len = useTransform(progress, (v) => (reduced ? 1 : v));
  const color = tone === 'light' ? 'rgba(255,255,255,.18)' : 'rgba(20,87,58,.16)';
  const common = { stroke: color, strokeWidth: 2, fill: 'none', style: { pathLength: len } };
  return (
    <svg ref={ref} viewBox="0 0 900 450" className={cn('pointer-events-none', className)} aria-hidden preserveAspectRatio="xMidYMid slice">
      <motion.rect x="20" y="20" width="860" height="410" rx="4" {...common} />
      <motion.path d="M450 20V430" {...common} strokeWidth={4} />
      <motion.path d="M306 20V430M594 20V430" {...common} strokeDasharray="1 0" />
      <motion.path d="M450 225m-46 0a46 46 0 1 0 92 0a46 46 0 1 0 -92 0" {...common} />
    </svg>
  );
}
