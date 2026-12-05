import { Languages } from 'lucide-react';
import { useI18n } from '@/i18n';
import { cn } from '@/lib/utils';

/** Sélecteur FR / AR mémorisé. */
export function LanguageSwitch({ className, light }: { className?: string; light?: boolean }) {
  const { locale, setLocale, t } = useI18n();
  return (
    <div role="group" aria-label={t('common.language')} className={cn('inline-flex items-center rounded-full p-1 text-sm font-bold', light ? 'bg-white/10 text-white' : 'bg-muted', className)}>
      <Languages className="mx-1.5 h-4 w-4 opacity-60" aria-hidden />
      {(['fr', 'ar'] as const).map((l) => (
        <button
          key={l}
          type="button"
          lang={l}
          aria-pressed={locale === l}
          onClick={() => setLocale(l)}
          className={cn(
            'min-h-8 min-w-10 rounded-full px-2.5 transition-colors',
            locale === l ? (light ? 'bg-white text-hn-deep' : 'bg-primary text-primary-foreground') : 'opacity-70 hover:opacity-100',
          )}
        >
          {l === 'fr' ? 'FR' : 'ع'}
        </button>
      ))}
    </div>
  );
}
