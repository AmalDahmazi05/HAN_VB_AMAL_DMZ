import { Moon, Sun } from 'lucide-react';
import { useTheme } from '@/hooks/useTheme';
import { useI18n } from '@/i18n';
import { cn } from '@/lib/utils';

export function ThemeToggle({ className }: { className?: string }) {
  const { theme, toggle } = useTheme();
  const { t } = useI18n();
  const label = theme === 'dark' ? t('common.themeLight') : t('common.themeDark');
  return (
    <button type="button" onClick={toggle} aria-label={label} title={label} className={cn('grid h-10 w-10 place-items-center rounded-full transition-colors hover:bg-accent/15', className)}>
      {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
    </button>
  );
}
