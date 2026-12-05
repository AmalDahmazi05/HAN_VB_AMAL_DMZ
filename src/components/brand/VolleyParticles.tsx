import { motion } from 'framer-motion';
import { useMemo } from 'react';
import { useReducedMotion } from '@/hooks/useReducedMotion';

/** Ballon de volley stylisé (SVG). */
export function VolleyBall({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden>
      <circle cx="32" cy="32" r="30" fill="#fff" />
      <g fill="none" stroke="#14573A" strokeWidth="3" strokeLinecap="round">
        <circle cx="32" cy="32" r="30" />
        <path d="M32 2c9 10 10 34 0 60" />
        <path d="M5 20c15 5 38 3 54-6" />
        <path d="M6 45c14-10 36-11 52 1" />
      </g>
      <path d="M32 2c9 10 10 34 0 60A30 30 0 0 0 32 2z" fill="#1FA35C" opacity=".35" />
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
