import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva('inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold', {
  variants: {
    variant: {
      default: 'bg-primary text-primary-foreground',
      secondary: 'bg-secondary text-secondary-foreground',
      outline: 'border border-current',
      // Statuts de dossier (contraste AA vérifié sur fond clair et sombre)
      pending: 'bg-amber-100 text-amber-900 ring-1 ring-amber-300 dark:bg-amber-400/15 dark:text-amber-200 dark:ring-amber-400/30',
      validated: 'bg-emerald-100 text-emerald-900 ring-1 ring-emerald-300 dark:bg-emerald-400/15 dark:text-emerald-200 dark:ring-emerald-400/30',
      incomplete: 'bg-orange-100 text-orange-900 ring-1 ring-orange-300 dark:bg-orange-400/15 dark:text-orange-200 dark:ring-orange-400/30',
      refused: 'bg-red-100 text-red-900 ring-1 ring-red-300 dark:bg-red-400/15 dark:text-red-200 dark:ring-red-400/30',
      draft: 'bg-slate-100 text-slate-800 ring-1 ring-slate-300 dark:bg-slate-400/15 dark:text-slate-200 dark:ring-slate-400/30',
      important: 'bg-red-600 text-white',
    },
  },
  defaultVariants: { variant: 'default' },
});

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement>, VariantProps<typeof badgeVariants> {}
export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
