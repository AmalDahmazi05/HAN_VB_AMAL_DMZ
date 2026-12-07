import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useMotionValue, useSpring, useTransform, useScroll } from 'framer-motion';
import { ArrowDown, ArrowRight, UserRound } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { useI18n } from '@/i18n';
import { club, defaultGallery, isSet, stats } from '@/config/club';
import { Button } from '@/components/ui/button';
import { Magnetic } from '@/components/brand/Magnetic';
import { Counter } from '@/components/brand/Counter';
import { VolleyParticles } from '@/components/brand/VolleyParticles';
import { CourtLines } from '@/components/brand/CourtLines';
import { VolleyNet } from '@/components/brand/VolleyNet';
import { LogoImage } from '@/components/brand/ResponsiveImage';
import { useFinePointer, useReducedMotion } from '@/hooks/useReducedMotion';
import { scrollToId } from '@/hooks/useSmoothScroll';
import { supabase, supabaseConfigured } from '@/lib/supabase';

/** Diaporama d'arrière-plan : photos du club floutées, en fondu enchaîné. */
function BackgroundSlideshow() {
  const reduced = useReducedMotion();
  const [i, setI] = useState(0);
  useEffect(() => {
    if (reduced) return;
    const id = setInterval(() => setI((x) => (x + 1) % defaultGallery.length), 6000);
    return () => clearInterval(id);
  }, [reduced]);
  return (
    <div aria-hidden className="absolute inset-0 overflow-hidden">
      {defaultGallery.map((g, idx) => (
        <picture key={g.image}>
          <source type="image/avif" srcSet={`/images/${g.image}-480.avif`} />
          <source type="image/webp" srcSet={`/images/${g.image}-480.webp`} />
          <img
            src={`/images/${g.image}-480.jpg`}
            alt=""
            loading={idx === 0 ? 'eager' : 'lazy'}
            className="absolute inset-0 h-full w-full scale-110 object-cover blur-[6px] transition-opacity ease-in-out"
            style={{ opacity: idx === i ? 0.55 : 0, transitionDuration: "2000ms" }}
          />
        </picture>
      ))}
      {/* Voile vert sombre + vignettage */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(20,87,58,.55)_0%,rgba(6,18,12,.92)_70%)]" />
      <div className="absolute inset-0 bg-gradient-to-b from-hn-ink/60 via-transparent to-hn-ink" />
    </div>
  );
}

/** Logo flottant : lévitation, rotation 3D (souris / gyroscope), halo pulsé, ombre au sol. */
function FloatingLogo() {
  const { t } = useI18n();
  const fine = useFinePointer();
  const reduced = useReducedMotion();
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const rotY = useSpring(useTransform(mx, [-1, 1], [-22, 22]), { stiffness: 70, damping: 14 });
  const rotX = useSpring(useTransform(my, [-1, 1], [16, -16]), { stiffness: 70, damping: 14 });
  const shadowX = useTransform(rotY, [-22, 22], [24, -24]);

  useEffect(() => {
    if (reduced) return;
    const onMove = (e: PointerEvent) => {
      mx.set((e.clientX / window.innerWidth) * 2 - 1);
      my.set((e.clientY / window.innerHeight) * 2 - 1);
    };
    // Gyroscope (mobile) : utilisé s'il est disponible sans demande d'autorisation
    const onTilt = (e: DeviceOrientationEvent) => {
      if (e.gamma == null || e.beta == null) return;
      mx.set(Math.max(-1, Math.min(1, e.gamma / 30)));
      my.set(Math.max(-1, Math.min(1, (e.beta - 45) / 30)));
    };
    if (fine) window.addEventListener('pointermove', onMove, { passive: true });
    else window.addEventListener('deviceorientation', onTilt, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('deviceorientation', onTilt);
    };
  }, [fine, reduced, mx, my]);

  return (
    <div className="relative mx-auto flex w-[min(58vw,30vh,320px)] flex-col items-center" style={{ perspective: 900 }}>
      {/* Halo vert pulsé */}
      <div aria-hidden className="absolute left-1/2 top-[42%] h-[130%] w-[130%] -translate-x-1/2 -translate-y-1/2">
        <div className="h-full w-full animate-halo-pulse rounded-full bg-[radial-gradient(circle,rgba(31,163,92,.65)_0%,rgba(31,163,92,.18)_40%,transparent_68%)] blur-2xl" />
      </div>
      {/* Anneau-croissant en orbite */}
      <motion.svg
        aria-hidden
        viewBox="0 0 200 200"
        className="absolute left-1/2 top-[44%] h-[125%] w-[125%] -translate-x-1/2 -translate-y-1/2 text-hn-vivid/50"
        animate={reduced ? undefined : { rotate: 360 }}
        transition={{ duration: 40, repeat: Infinity, ease: 'linear' }}
      >
        <circle cx="100" cy="100" r="96" fill="none" stroke="currentColor" strokeWidth=".6" strokeDasharray="2 6" />
        <path d="M100 4a96 96 0 0 1 0 192" fill="none" stroke="#fff" strokeOpacity=".35" strokeWidth="1.2" />
      </motion.svg>

      <div className="relative w-full animate-levitate">
        <motion.div className="preserve-3d relative" style={{ rotateX: rotX, rotateY: rotY }}>
          <LogoImage size={640} priority alt={t('meta.title')} className="relative h-auto w-full select-none drop-shadow-[0_25px_35px_rgba(0,0,0,.55)]" />
          {/* Reflet lumineux qui balaye l'écusson */}
          {!reduced && (
            <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden" style={{ maskImage: 'url(/images/logo-hanvb-320.webp)', maskSize: '100% 100%', WebkitMaskImage: 'url(/images/logo-hanvb-320.webp)', WebkitMaskSize: '100% 100%' }}>
              <motion.div
                className="absolute -inset-y-10 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-white/35 to-transparent"
                animate={{ x: ['-150%', '400%'] }}
                transition={{ duration: 2.4, repeat: Infinity, repeatDelay: 4.5, ease: 'easeInOut' }}
              />
            </div>
          )}
        </motion.div>
      </div>
      {/* Ombre portée mobile au sol */}
      <motion.div aria-hidden style={{ x: shadowX }} className="mt-6 h-6 w-2/3 animate-shadow-breathe rounded-[50%] bg-black/70 blur-md" />
    </div>
  );
}

const MIN_MEMBERS_SHOWN = 20;

function useStats() {
  return useQuery({
    queryKey: ['public-stats'],
    enabled: supabaseConfigured,
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('public_stats');
      if (error) throw error;
      return data as { members: number; categories: number };
    },
  });
}

export function Hero() {
  const { t, locale } = useI18n();
  const reduced = useReducedMotion();
  const { data: live } = useStats();
  const { scrollY } = useScroll();
  const contentY = useTransform(scrollY, [0, 600], [0, reduced ? 0 : 120]);
  const contentO = useTransform(scrollY, [0, 500], [1, reduced ? 1 : 0.2]);

  // Le compteur automatique n'apparaît qu'à partir de MIN_MEMBERS_SHOWN membres validés
  // (un « 1+ » ou « 3+ » ferait vide en début de saison).
  const members = isSet(stats.members) ? (stats.members as number) : live?.members && live.members >= MIN_MEMBERS_SHOWN ? live.members : null;
  const counters = [
    { label: t('home.hero.statSince'), node: <Counter from={2000} to={club.foundedYear} duration={2.2} /> },
    members != null && { label: t('home.hero.statMembers'), node: <Counter to={members} suffix="+" /> },
    isSet(stats.teams) && { label: t('home.hero.statTeams'), node: <Counter to={stats.teams as number} /> },
    isSet(stats.categories) && { label: t('home.hero.statCategories'), node: <Counter to={stats.categories as number} /> },
  ].filter(Boolean) as { label: string; node: JSX.Element }[];

  const title = t('home.hero.title');
  const words = title.split(' ');

  return (
    <section aria-labelledby="hero-title" className="relative isolate flex min-h-[100svh] flex-col overflow-hidden bg-hn-ink text-white">
      <BackgroundSlideshow />
      <div className="net-mesh absolute inset-0 text-white/[0.05]" aria-hidden />
      <CourtLines className="absolute inset-x-0 bottom-0 top-[var(--header-h)] h-[calc(100%-var(--header-h))] w-full" />
      <VolleyParticles />
      <div className="grain absolute inset-0" aria-hidden />

      {/* Lettrage géant en contour derrière le logo (profondeur) */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-[18%] select-none text-center font-display text-[30vw] leading-none text-transparent opacity-25 md:top-[8%] md:text-[22vw]" style={{ WebkitTextStroke: '1.5px rgba(255,255,255,.5)', fontFamily: '"Big Shoulders Display", sans-serif' }}>
        HANVB
      </div>

      <motion.div style={{ y: contentY, opacity: contentO }} className="container relative z-10 flex flex-1 flex-col items-center justify-center pb-10 pt-[calc(var(--header-h)+1.5rem)] text-center">
        <motion.span initial={reduced ? false : { opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="eyebrow mb-6 border-white/20 bg-white/10 text-white backdrop-blur">
          <span className="h-2 w-2 animate-pulse rounded-full bg-hn-vivid" aria-hidden />
          {t('home.hero.eyebrow')}
        </motion.span>

        <FloatingLogo />

        <div className="relative mt-6 isolate">
        <VolleyNet className="absolute left-1/2 top-[8%] -z-10 h-[84%] w-[100vw] -translate-x-1/2 rtl:max-sm:top-[-10%] rtl:max-sm:h-[120%]" />
        <h1 id="hero-title" className="max-w-5xl drop-shadow-[0_4px_18px_rgba(0,0,0,.65)] font-display text-[clamp(2.4rem,7.5vw,6.5rem)] leading-[0.92]" aria-label={title}>
          {words.map((w, i) => (
            <span key={i} className="word-mask" aria-hidden>
              <motion.span
                className={i >= words.length - (locale === 'ar' ? 2 : 3) ? 'text-grad inline-block' : 'inline-block'}
                initial={reduced ? false : { y: '105%' }}
                animate={{ y: 0 }}
                transition={{ duration: 0.8, delay: 0.3 + i * 0.07, ease: [0.22, 1, 0.36, 1] }}
              >
                {w}
              </motion.span>
              {i < words.length - 1 && ' '}
            </span>
          ))}
        </h1>
        </div>
        <motion.p initial={reduced ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.9 }} className="mt-5 max-w-2xl text-base text-white/80 md:text-lg">
          {t('home.hero.subtitle')}
        </motion.p>

        <motion.div initial={reduced ? false : { opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.05 }} className="mt-8 flex w-full flex-col items-center justify-center gap-3 sm:w-auto sm:flex-row">
          <Magnetic>
            <Button asChild size="xl" variant="vivid" className="w-full min-w-[15rem] sm:w-auto">
              <Link to="/inscription">
                {t('home.hero.join')}
                <ArrowRight className="flip-rtl" />
              </Link>
            </Button>
          </Magnetic>
          <Magnetic>
            <Button asChild size="xl" variant="outline-white" className="w-full min-w-[15rem] sm:w-auto">
              <Link to="/espace">
                <UserRound />
                {t('home.hero.member')}
              </Link>
            </Button>
          </Magnetic>
        </motion.div>

        {counters.length > 0 && (
          <motion.dl
            initial={reduced ? false : { opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1.25 }}
            className="mt-10 grid w-full max-w-3xl gap-3"
            style={{ gridTemplateColumns: `repeat(${Math.min(counters.length, 4)}, minmax(0, 1fr))` }}
          >
            {counters.map((c) => (
              <div key={c.label} className="glass rounded-3xl px-3 py-4">
                <dt className="text-[11px] font-semibold uppercase tracking-widest text-white/65">{c.label}</dt>
                <dd className="mt-1 font-display text-3xl text-white md:text-5xl" style={{ fontFamily: '"Big Shoulders Display", sans-serif' }}>
                  {c.node}
                </dd>
              </div>
            ))}
          </motion.dl>
        )}
      </motion.div>

      <button type="button" onClick={() => scrollToId('club')} className="relative z-10 mx-auto mb-6 flex flex-col items-center gap-1 text-xs font-semibold uppercase tracking-widest text-white/60 transition hover:text-white">
        {t('home.hero.scroll')}
        <ArrowDown className="h-4 w-4 animate-bounce motion-reduce:animate-none" />
      </button>
    </section>
  );
}
