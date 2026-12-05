import { Link } from 'react-router-dom';
import { useI18n } from '@/i18n';
import { Button } from '@/components/ui/button';
import { VolleyBall } from '@/components/brand/VolleyParticles';
import { CourtLines } from '@/components/brand/CourtLines';

export default function NotFound() {
  const { t } = useI18n();
  return (
    <section className="section-deep grain grid min-h-[100svh] place-items-center px-6 text-center">
      <CourtLines className="absolute inset-0 h-full w-full" />
      <div className="relative">
        <p className="font-display text-[10rem] leading-none text-hn-vivid" style={{ fontFamily: '"Big Shoulders Display", sans-serif' }}>
          4<VolleyBall className="mx-1 inline-block h-[0.7em] w-[0.7em] animate-bounce align-baseline motion-reduce:animate-none" />4
        </p>
        <h1 className="font-display text-5xl">{t('notFound.title')}</h1>
        <p className="mt-3 text-white/75">{t('notFound.text')}</p>
        <Button asChild variant="vivid" size="lg" className="mt-8"><Link to="/">{t('notFound.back')}</Link></Button>
      </div>
    </section>
  );
}
