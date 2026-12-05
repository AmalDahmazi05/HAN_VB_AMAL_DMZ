import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import type { ElementType } from 'react';

/** Titre XXL qui se révèle mot à mot (masque + glissement). */
export function KineticTitle({ text, as: Tag = 'h2', className, delay = 0, highlight }: { text: string; as?: ElementType; className?: string; delay?: number; highlight?: number[] }) {
  const reduced = useReducedMotion();
  const words = text.split(' ');
  return (
    <Tag className={cn('section-title', className)} aria-label={text}>
      {words.map((w, i) => (
        <span key={i} className="inline-block overflow-hidden pb-[0.08em] align-bottom" aria-hidden>
          <motion.span
            className={cn('inline-block', highlight?.includes(i) && 'text-accent')}
            initial={reduced ? false : { y: '110%', rotate: 4 }}
            whileInView={{ y: '0%', rotate: 0 }}
            viewport={{ once: true, margin: '-10% 0px' }}
            transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1], delay: delay + i * 0.06 }}
          >
            {w}
          </motion.span>
          {i < words.length - 1 && ' '}
        </span>
      ))}
    </Tag>
  );
}
