import { cn } from 'cn';
import { Tabs as TabsPrimitive } from 'radix-ui';
import type { ComponentProps } from 'react';

export const Tabs = TabsPrimitive.Root;
export const TabsContent = TabsPrimitive.Content;

export function TabsList({ className, ...props }: ComponentProps<typeof TabsPrimitive.List>) {
  return <TabsPrimitive.List className={cn('flex flex-wrap', className)} {...props} />;
}

export function TabsTrigger({ className, ...props }: ComponentProps<typeof TabsPrimitive.Trigger>) {
  return (
    <TabsPrimitive.Trigger
      className={cn(
        'relative h-11 rounded px-2.5 text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-foreground',
        'after:absolute after:inset-x-2.5 after:bottom-0 after:h-0.75 after:rounded-full hover:after:bg-input',
        'data-[state=active]:font-semibold data-[state=active]:text-foreground data-[state=active]:after:bg-brand',
        className,
      )}
      {...props}
    />
  );
}
