import { motion, useMotionValue, useSpring } from 'framer-motion';
import { useEffect, useState } from 'react';
import { VOLLEY_SEAMS } from './VolleyParticles';
import { useFinePointer, useReducedMotion } from '@/hooks/useReducedMotion';

/**
 * Curseur personnalisé (desktop) : un point + un anneau en forme de ballon qui
 * grossit sur les éléments interactifs. Désactivé au tactile et en reduced-motion.
 */
export function CustomCursor() {
  const fine = useFinePointer();
  const reduced = useReducedMotion();
  const x = useMotionValue(-100);
  const y = useMotionValue(-100);
  const sx = useSpring(x, { stiffness: 400, damping: 35, mass: 0.5 });
  const sy = useSpring(y, { stiffness: 400, damping: 35, mass: 0.5 });
  const [hover, setHover] = useState(false);
  const [down, setDown] = useState(false);
  const [visible, setVisible] = useState(false);
  const enabled = fine && !reduced;

  useEffect(() => {
    if (!enabled) return;
    document.documentElement.classList.add('has-custom-cursor');
    const move = (e: PointerEvent) => {
      x.set(e.clientX);
      y.set(e.clientY);
      setVisible(true);
      const el = e.target as HTMLElement | null;
      setHover(!!el?.closest('a, button, [role="button"], label, summary, [data-cursor="hover"]'));
    };
    const leave = () => setVisible(false);
    const d = () => setDown(true);
    const u = () => setDown(false);
    window.addEventListener('pointermove', move, { passive: true });
    document.addEventListener('pointerleave', leave);
    window.addEventListener('pointerdown', d);
    window.addEventListener('pointerup', u);
    return () => {
      document.documentElement.classList.remove('has-custom-cursor');
      window.removeEventListener('pointermove', move);
      document.removeEventListener('pointerleave', leave);
      window.removeEventListener('pointerdown', d);
      window.removeEventListener('pointerup', u);
    };
  }, [enabled, x, y]);

  if (!enabled) return null;
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-[200]" style={{ opacity: visible ? 1 : 0 }}>
      <motion.div className="absolute left-0 top-0 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-hn-vivid" style={{ x, y }} />
      <motion.div
        className="absolute left-0 top-0 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-hn-vivid mix-blend-difference transition-[width,height,background-color] duration-200"
        style={{ x: sx, y: sy, width: hover ? 56 : 32, height: hover ? 56 : 32, backgroundColor: hover ? 'rgba(31,163,92,.18)' : 'transparent', scale: down ? 0.85 : 1 }}
      >
        {/* panneaux d'un ballon de volley */}
        <svg viewBox="2 2 20 20" className="h-full w-full opacity-70" fill="none" stroke="#1FA35C" strokeWidth="1" strokeLinecap="round">
          {VOLLEY_SEAMS.map((d) => <path key={d} d={d} />)}
        </svg>
      </motion.div>
    </div>
  );
}
