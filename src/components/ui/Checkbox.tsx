import { cn } from 'cn';
import { CheckIcon, SquareIcon } from 'lucide-react';
import { Checkbox as CheckboxPrimitive } from 'radix-ui';
import type { ReactNode } from 'react';

interface CheckboxProps {
  checked: boolean | 'indeterminate';
  onChange: (isChecked: boolean) => void;
  disabled?: boolean;
  className?: string;
  children: ReactNode;
}

export function Checkbox({ checked, onChange, disabled, className, children }: CheckboxProps) {
  return (
    <label className={cn('flex items-start gap-2 p-2 leading-5', disabled && 'opacity-50', className)}>
      <CheckboxPrimitive.Root
        checked={checked}
        disabled={disabled}
        onCheckedChange={(newValue) => onChange(newValue === true)}
        className={cn(
          'mt-0.5 size-4 shrink-0 rounded-xs border border-muted-foreground outline-none',
          'focus-visible:ring-2 focus-visible:ring-foreground focus-visible:ring-offset-1 focus-visible:ring-offset-background',
          'data-[state=checked]:border-brand data-[state=checked]:bg-brand data-[state=checked]:text-background',
          'data-[state=indeterminate]:border-brand data-[state=indeterminate]:text-brand',
        )}
      >
        <CheckboxPrimitive.Indicator className="grid place-content-center">
          {checked === 'indeterminate'
            ? <SquareIcon className="size-2 fill-current" />
            : <CheckIcon className="size-3" strokeWidth={3} />}
        </CheckboxPrimitive.Indicator>
      </CheckboxPrimitive.Root>
      {children}
    </label>
  );
}
