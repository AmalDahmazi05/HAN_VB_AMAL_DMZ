import { motion } from 'framer-motion';
import { useMemo } from 'react';
import { useReducedMotion } from '@/hooks/useReducedMotion';

/** Tracés des panneaux d'un ballon de volley (3 groupes de bandes courbes), repère 24×24. */
export const VOLLEY_SEAMS = [
  'M11.1 7.1a16.55 16.55 0 0 1 10.9 4',
  'M12 12a12.6 12.6 0 0 1-8.7 5',
  'M16.8 13.6a16.55 16.55 0 0 1-9 7.5',
  'M20.7 17a12.8 12.8 0 0 0-8.7-5 13.3 13.3 0 0 1 0-10',
  'M6.3 3.8a16.55 16.55 0 0 0 1.9 11.5',
];

/** Ballon de volley stylisé (SVG) : panneaux courbes, un panneau teinté aux couleurs du club. */
export function VolleyBall({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <defs>
        <radialGradient id="vb-shade" cx="35%" cy="30%" r="75%">
          <stop offset="0" stopColor="#fff" />
          <stop offset=".75" stopColor="#f1f5f2" />
          <stop offset="1" stopColor="#cfdcd4" />
        </radialGradient>
      </defs>
      <circle cx="12" cy="12" r="10" fill="url(#vb-shade)" />
      {/* panneau vert (entre la couture verticale et la courbe du haut) */}
      <path d="M12 2a10 10 0 0 1 9.95 9.1 16.55 16.55 0 0 0-10.85-4A13.3 13.3 0 0 1 12 2z" fill="#1FA35C" />
      <path d="M12 12a12.8 12.8 0 0 1 8.7 5A10 10 0 0 1 7.8 21.1a16.55 16.55 0 0 0 9-7.5A12.6 12.6 0 0 0 12 12z" fill="#14573A" opacity=".9" />
      <g fill="none" stroke="#14573A" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="10" />
        {VOLLEY_SEAMS.map((d) => <path key={d} d={d} />)}
      </g>
    </svg>
  );
}

/** Particules + ballons flottants dans le hero (légers, décoratifs). */
export function VolleyParticles({ count = 14 }: { count?: number }) {
  const reduced = useReducedMotion();
  const items = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        id: i,
        left: (i * 37) % 100,
        top: (i * 53) % 100,
        size: i % 5 === 0 ? 34 + (i % 3) * 10 : 4 + (i % 4) * 3,
        ball: i % 5 === 0,
        dur: 10 + (i % 6) * 3,
        delay: (i % 7) * 0.8,
      })),
    [count],
  );
  if (reduced) return null;
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      {items.map((p) => (
        <motion.div
          key={p.id}
          className="absolute"
          style={{ left: `${p.left}%`, top: `${p.top}%`, width: p.size, height: p.size }}
          animate={{ y: [0, -40, 0], x: [0, p.id % 2 ? 18 : -18, 0], rotate: p.ball ? [0, 180, 360] : 0, opacity: p.ball ? [0.25, 0.5, 0.25] : [0.2, 0.7, 0.2] }}
          transition={{ duration: p.dur, repeat: Infinity, ease: 'easeInOut', delay: p.delay }}
        >
          {p.ball ? <VolleyBall className="h-full w-full drop-shadow-lg" /> : <span className="block h-full w-full rounded-full bg-hn-vivid shadow-[0_0_12px_#1FA35C]" />}
        </motion.div>
      ))}
    </div>
  );
}
