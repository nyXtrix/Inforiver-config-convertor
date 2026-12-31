import { cn } from 'cn';
import { CircleCheckIcon, CircleXIcon, InfoIcon, TriangleAlertIcon } from 'lucide-react';
import type { ReactNode } from 'react';

type MessageType = 'info' | 'success' | 'warning' | 'error';

const messageStyles = {
  info: { Icon: InfoIcon, box: 'bg-muted', icon: 'text-muted-foreground' },
  success: { Icon: CircleCheckIcon, box: 'border-success-border bg-success-muted', icon: 'text-success' },
  warning: { Icon: TriangleAlertIcon, box: 'border-warning-border bg-warning-muted', icon: 'text-warning' },
  error: { Icon: CircleXIcon, box: 'border-error-border bg-error-muted', icon: 'text-error' },
};

interface MessageBarProps {
  type: MessageType;
  children: ReactNode;
}

export function MessageBar({ type, children }: MessageBarProps) {
  const { Icon, box, icon } = messageStyles[type];
  return (
    <div role={type === 'error' || type === 'warning' ? 'alert' : 'status'} className={cn('flex items-start gap-2 rounded border px-3 py-2', box)}>
      <Icon className={cn('size-5 shrink-0', icon)} aria-hidden />
      <div className="min-w-0 wrap-anywhere">{children}</div>
    </div>
  );
}
