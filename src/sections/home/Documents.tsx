import { Link } from 'react-router-dom';
import { ArrowRight, FileDown } from 'lucide-react';
import { useI18n } from '@/i18n';
import { documents, season } from '@/config/club';
import { SectionHeading } from '@/components/brand/SectionHeading';
import { Reveal, RevealLi } from '@/components/brand/Reveal';
import { Button } from '@/components/ui/button';
import { Magnetic } from '@/components/brand/Magnetic';
import { Crescent } from '@/components/brand/Crescent';
import { SectionDivider } from '@/components/brand/SectionDivider';

/** Bouton de téléchargement du PDF officiel (réutilisé à l'étape 2 de l'inscription). */
export function DownloadFormsButton({ variant = 'vivid', className }: { variant?: 'vivid' | 'default' | 'outline'; className?: string }) {
  const { t } = useI18n();
  return (
    <Button asChild size="lg" variant={variant} className={className + ' h-auto min-h-14 whitespace-normal py-3 text-start'}>
      <a href={documents.authorizationAndMedical.url} download={documents.authorizationAndMedical.fileName}>
        <FileDown className="!size-5" />
        <span>{t('home.docs.button')}</span>
      </a>
    </Button>
  );
}

export function Documents() {
  const { t, tl, pick } = useI18n();
  const steps = tl('home.docs.steps');
  return (
    <>
      <SectionDivider variant="diagonal" className="text-hn-ink" />
      <section id="documents" aria-label={t('home.docs.eyebrow')} className="section-deep grain section !pt-12">
        <Crescent className="absolute -start-24 top-1/3 h-96 w-96 text-hn-vivid/10" />
        <div className="net-mesh absolute inset-0 text-white/[0.04]" aria-hidden />
        <div className="container relative grid gap-12 lg:grid-cols-[1.1fr_1fr] lg:items-center">
          <div>
            <SectionHeading light eyebrow={t('home.docs.eyebrow')} title={t('home.docs.title')} intro={pick(documents.authorizationAndMedical.title)} className="mb-8" />
            <Reveal className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <Magnetic>
                <DownloadFormsButton />
              </Magnetic>
              <Button asChild size="lg" variant="outline-white">
                <Link to="/inscription">
                  {t('home.docs.cta')}
                  <ArrowRight className="flip-rtl" />
                </Link>
              </Button>
            </Reveal>
            <p className="mt-6 text-sm text-white/60">{t('home.docs.season', { season: season.label })}</p>
          </div>

          <ol className="relative grid gap-3" aria-label={t('home.docs.instruction')}>
            {steps.map((s, i) => (
              <RevealLi key={s} delay={i * 0.08} className="glass group flex items-center gap-5 rounded-3xl p-4 pe-6 transition hover:bg-white/15">
                  <span className="font-display text-5xl leading-none text-hn-vivid transition group-hover:scale-110" style={{ fontFamily: '"Big Shoulders Display", sans-serif' }} aria-hidden>
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <span className="text-lg font-semibold">{s}</span>
              </RevealLi>
            ))}
          </ol>
        </div>
      </section>
      <SectionDivider variant="curve" flip className="text-hn-ink" />
    </>
  );
}
