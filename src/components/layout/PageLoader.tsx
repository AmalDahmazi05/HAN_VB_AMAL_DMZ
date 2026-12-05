import { useI18n } from '@/i18n';
import { VolleyBall } from '@/components/brand/VolleyParticles';

/** Chargement : ballon qui rebondit. */
export function PageLoader({ full = true }: { full?: boolean }) {
  const { t } = useI18n();
  return (
    <div role="status" className={full ? 'grid min-h-[60vh] place-items-center' : 'grid place-items-center py-16'}>
      <div className="flex flex-col items-center gap-3">
        <VolleyBall className="h-12 w-12 animate-bounce motion-reduce:animate-none" />
        <span className="text-sm font-medium text-muted-foreground">{t('common.loading')}</span>
      </div>
    </div>
  );
}
