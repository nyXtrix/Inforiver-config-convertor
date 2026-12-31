import { InforiverLogo } from '@/components/ui/InforiverLogo';
import strings from '@/constant/en-us.json';
import type { AppLayoutProps } from '@/types/component.types';

const pageWidth = 'mx-auto w-full max-w-[1800px] px-[clamp(16px,2.5vw,48px)]';

export function AppLayout({ headerActions, children }: AppLayoutProps) {
  return (
    <div className="min-h-dvh">
      <header className="border-b bg-background">
        <div className={`${pageWidth} flex items-center justify-between gap-2 py-3`}>
          <h1>
            <InforiverLogo className="h-10" />
            <span className="sr-only">{strings.productName}</span>
          </h1>
          <div className="flex items-center gap-1">{headerActions}</div>
        </div>
      </header>
      <main className={`${pageWidth} py-6 max-[480px]:py-4`}>{children}</main>
    </div>
  );
}
