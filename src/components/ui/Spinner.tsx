import { cn } from 'cn';
import { LoaderCircleIcon } from 'lucide-react';

interface SpinnerProps {
  label?: string;
  className?: string;
}

export function Spinner({ label, className }: SpinnerProps) {
  const icon = <LoaderCircleIcon className={cn('size-5 animate-spin', !label && className)} aria-hidden />;
  if (!label) return icon;
  return <span className={cn('flex items-center gap-2', className)}>{icon}{label}</span>;
}
