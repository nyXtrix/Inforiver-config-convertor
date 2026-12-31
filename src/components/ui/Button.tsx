import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from 'cn';
import { Slot } from 'radix-ui';
import type { ComponentProps } from 'react';

const buttonClasses = cva(
  [
    'inline-flex shrink-0 items-center justify-center gap-1.5 rounded border border-transparent whitespace-nowrap',
    'transition-colors outline-none focus-visible:ring-2 focus-visible:ring-foreground focus-visible:ring-offset-1 focus-visible:ring-offset-background',
    'disabled:cursor-not-allowed disabled:opacity-50',
    '[&_svg]:pointer-events-none [&_svg]:shrink-0',
  ],
  {
    variants: {
      variant: {
        primary: 'bg-primary text-primary-foreground enabled:hover:bg-primary-hover',
        outline: 'border-input bg-background hover:bg-accent disabled:hover:bg-background',
        ghost: 'hover:bg-accent disabled:hover:bg-transparent',
      },
      size: {
        default: 'h-8 min-w-24 px-3 font-semibold [&_svg]:size-5',
        small: 'h-6 px-2 text-xs [&_svg]:size-4',
        icon: 'size-8 [&_svg]:size-5',
        smallIcon: 'size-6 [&_svg]:size-4',
      },
    },
    defaultVariants: { variant: 'outline', size: 'default' },
  },
);

interface ButtonProps extends ComponentProps<'button'>, VariantProps<typeof buttonClasses> {
  asChild?: boolean;
}

export function Button({ className, variant, size, asChild = false, type = 'button', ...props }: ButtonProps) {
  const classes = cn(buttonClasses({ variant, size }), className);
  if (asChild) return <Slot.Root className={classes} {...props} />;
  return <button type={type} className={classes} {...props} />;
}
