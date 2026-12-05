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
      {/* Terrain 18 × 9 m vu de dessus (échelle : 40 unités = 1 m) */}
      <motion.rect x="90" y="45" width="720" height="360" {...common} />
      {/* Lignes d'attaque à 3 m du filet, prolongées en pointillés hors du terrain */}
      <motion.path d="M330 45V405M570 45V405" {...common} />
      <motion.path d="M330 45V15M330 405V435M570 45V15M570 405V435" {...common} strokeDasharray="6 8" />
      {/* Ligne centrale + filet (bande maillée) */}
      <motion.path d="M450 45V405" {...common} />
      <motion.path d="M444 25V425M456 25V425" {...common} strokeWidth={1} />
      <motion.path d="M444 25H456M444 425H456" {...common} strokeWidth={1} />
      {Array.from({ length: 20 }, (_, i) => (
        <motion.path key={i} d={`M444 ${25 + i * 20}L456 ${45 + i * 20}M456 ${25 + i * 20}L444 ${45 + i * 20}`} {...common} strokeWidth={0.8} />
      ))}
      {/* Poteaux du filet, hors du terrain */}
      <motion.circle cx="450" cy="18" r="7" {...common} strokeWidth={3} />
      <motion.circle cx="450" cy="432" r="7" {...common} strokeWidth={3} />
      {/* Zones de service : petits traits derrière les lignes de fond */}
      <motion.path d="M70 45H90M70 405H90M810 45H830M810 405H830" {...common} />
    </svg>
  );
}
