import * as React from 'react';
import * as ProgressPrimitive from '@radix-ui/react-progress';
import { cn } from '@/lib/utils';

export const Progress = React.forwardRef<React.ElementRef<typeof ProgressPrimitive.Root>, React.ComponentPropsWithoutRef<typeof ProgressPrimitive.Root>>(
  ({ className, value, ...props }, ref) => (
    <ProgressPrimitive.Root ref={ref} className={cn('relative h-2 w-full overflow-hidden rounded-full bg-muted', className)} value={value} {...props}>
      <ProgressPrimitive.Indicator
        className="h-full rounded-full bg-gradient-to-r from-hn-deep to-hn-vivid transition-all duration-500 rtl:bg-gradient-to-l"
        style={{ width: `${value ?? 0}%`, marginInlineStart: 0 }}
      />
    </ProgressPrimitive.Root>
  ),
);
Progress.displayName = 'Progress';
