import { cn } from 'cn';
import { Switch as SwitchPrimitive } from 'radix-ui';
import type { ReactNode } from 'react';

interface SwitchProps {
  checked: boolean;
  onChange: (isChecked: boolean) => void;
  children: ReactNode;
}

export function Switch({ checked, onChange, children }: SwitchProps) {
  return (
    <label className="flex w-fit items-center gap-2">
      <SwitchPrimitive.Root
        checked={checked}
        onCheckedChange={onChange}
        className={cn(
          'flex h-5 w-10 shrink-0 items-center rounded-full border border-muted-foreground px-0.5 text-muted-foreground transition-colors outline-none',
          'focus-visible:ring-2 focus-visible:ring-foreground focus-visible:ring-offset-1 focus-visible:ring-offset-background',
          'data-[state=checked]:border-brand data-[state=checked]:bg-brand data-[state=checked]:text-background',
        )}
      >
        <SwitchPrimitive.Thumb className="size-3.5 rounded-full bg-current transition-transform data-[state=checked]:translate-x-5" />
      </SwitchPrimitive.Root>
      {children}
    </label>
  );
}
