import type { ComponentProps } from 'react';
import { Button } from './Button';
import { Tooltip } from './Tooltip';

interface IconButtonProps extends ComponentProps<typeof Button> {
  label: string;
}

export function IconButton({ label, variant = 'ghost', size = 'icon', ...props }: IconButtonProps) {
  return (
    <Tooltip text={label}>
      <Button variant={variant} size={size} aria-label={label} {...props} />
    </Tooltip>
  );
}
