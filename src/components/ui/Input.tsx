import { cn } from 'cn';
import type { ComponentProps } from 'react';

export function Input({ className, ...props }: ComponentProps<'input'>) {
  return (
    <input
      className={cn(
        'h-8 w-full min-w-0 rounded border border-input border-b-muted-foreground bg-background px-3 outline-none placeholder:text-muted-foreground',
        'focus:border-b-2 focus:border-b-brand aria-invalid:border-error',
        className,
      )}
      {...props}
    />
  );
}
