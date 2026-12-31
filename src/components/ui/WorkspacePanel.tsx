import type { ReactNode } from 'react';
import type { WorkspacePanelProps } from '@/types/component.types';

interface PanelPartProps {
  children: ReactNode;
}

export function WorkspacePanel({ ref, headingId, title, icon, children }: WorkspacePanelProps) {
  return (
    <section ref={ref} aria-labelledby={headingId} className="flex min-h-0 min-w-0 scroll-m-4 flex-col rounded bg-background shadow-sm">
      <h2 id={headingId} className="flex items-center gap-2 px-4 py-3 text-xl font-semibold">
        <span className="shrink-0 text-brand [&_svg]:size-5" aria-hidden>{icon}</span>
        {title}
      </h2>
      {children}
    </section>
  );
}

export function PanelContent({ children }: PanelPartProps) {
  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden border-y max-[899px]:h-[clamp(280px,60dvh,560px)] max-[899px]:flex-none">
      {children}
    </div>
  );
}

export function PanelFooter({ children }: PanelPartProps) {
  return <div className="flex flex-wrap gap-2 px-4 py-3">{children}</div>;
}
