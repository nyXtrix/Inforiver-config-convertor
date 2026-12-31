import { cn } from 'cn';
import { CheckIcon, ChevronDownIcon } from 'lucide-react';
import { Select as SelectPrimitive } from 'radix-ui';

interface SelectProps<Value extends string> {
  id?: string;
  value: Value;
  options: readonly { value: Value; label: string }[];
  onChange: (value: Value) => void;
}

export function Select<Value extends string>({ id, value, options, onChange }: SelectProps<Value>) {
  function handleChange(newValue: string) {
    const option = options.find((item) => item.value === newValue);
    if (option) onChange(option.value);
  }

  return (
    <SelectPrimitive.Root value={value} onValueChange={handleChange}>
      <SelectPrimitive.Trigger
        id={id}
        className={cn(
          'flex h-8 w-full items-center justify-between gap-2 rounded border border-input border-b-muted-foreground bg-background px-3 text-left outline-none',
          'focus-visible:border-b-2 focus-visible:border-b-brand data-[state=open]:border-b-2 data-[state=open]:border-b-brand',
        )}
      >
        <SelectPrimitive.Value />
        <ChevronDownIcon className="size-4 shrink-0 text-muted-foreground" />
      </SelectPrimitive.Trigger>
      <SelectPrimitive.Portal>
        <SelectPrimitive.Content
          position="popper"
          sideOffset={2}
          className="z-50 max-h-70 w-(--radix-select-trigger-width) overflow-y-auto rounded border bg-background p-1 shadow-lg"
        >
          <SelectPrimitive.Viewport>
            {options.map((option) => (
              <SelectPrimitive.Item
                key={option.value}
                value={option.value}
                className="flex h-8 cursor-pointer items-center gap-2 rounded pr-2 pl-7 outline-none data-highlighted:bg-accent data-[state=checked]:pl-2"
              >
                <SelectPrimitive.ItemIndicator><CheckIcon className="size-3" /></SelectPrimitive.ItemIndicator>
                <SelectPrimitive.ItemText>{option.label}</SelectPrimitive.ItemText>
              </SelectPrimitive.Item>
            ))}
          </SelectPrimitive.Viewport>
        </SelectPrimitive.Content>
      </SelectPrimitive.Portal>
    </SelectPrimitive.Root>
  );
}
