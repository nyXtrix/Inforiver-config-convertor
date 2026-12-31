import { cn } from 'cn';
import { CodeIcon, CopyIcon, DownloadIcon, EyeIcon, FileTextIcon, ListIcon } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Button } from '@/components/ui/Button';
import { MarkdownView } from '@/components/ui/MarkdownView';
import { MessageBar } from '@/components/ui/MessageBar';
import { Spinner } from '@/components/ui/Spinner';
import { PanelContent, PanelFooter, WorkspacePanel } from '@/components/ui/WorkspacePanel';
import strings from '@/constant/en-us.json';
import type { ConfigMarkdownPreviewProps, MarkdownViewMode } from '@/types/component.types';

function CenteredContent({ children }: { children: ReactNode }) {
  return <div className="grid flex-1 content-center justify-items-center gap-2 p-3 text-center">{children}</div>;
}

export function ConfigMarkdownPreview({ markdown, isGenerating, progress, error }: ConfigMarkdownPreviewProps) {
  const [viewMode, setViewMode] = useState<MarkdownViewMode>('preview');
  const [copyResult, setCopyResult] = useState<'success' | 'error'>();
  const panel = useRef<HTMLElement>(null);
  const wasGenerating = useRef(false);
  const isViewDisabled = !markdown || isGenerating;

  useEffect(() => setCopyResult(undefined), [markdown]);

  // Scroll to the result on small screens
  useEffect(() => {
    const isFinished = wasGenerating.current && !isGenerating;
    wasGenerating.current = isGenerating;
    if (!isFinished || (!markdown && !error)) return;
    const hasReducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
    panel.current?.scrollIntoView({ block: 'nearest', behavior: hasReducedMotion ? 'auto' : 'smooth' });
  }, [isGenerating, markdown, error]);

  async function copyMarkdown() {
    setCopyResult(undefined);
    try {
      await navigator.clipboard.writeText(markdown);
      setCopyResult('success');
    } catch (copyError) {
      console.error(strings.copyError, copyError);
      setCopyResult('error');
    }
  }

  function renderViewButton(mode: MarkdownViewMode, label: string, icon: ReactNode) {
    const isActive = viewMode === mode;
    return (
      <Button
        variant="ghost"
        size="small"
        aria-pressed={isActive}
        disabled={isViewDisabled}
        className={cn(isActive && !isViewDisabled && 'bg-accent text-brand')}
        onClick={() => setViewMode(mode)}
      >
        {icon}{label}
      </Button>
    );
  }

  function renderContent() {
    if (isGenerating) {
      const visualProgress = strings.generatingVisual
        .replace('{current}', String(progress.current))
        .replace('{total}', String(progress.total));
      return (
        <CenteredContent>
          <div role="status"><Spinner label={progress.total > 1 ? visualProgress : strings.generating} className="text-brand" /></div>
        </CenteredContent>
      );
    }

    if (!markdown) {
      return (
        <CenteredContent>
          <FileTextIcon className="size-10 text-muted-foreground" strokeWidth={1.25} aria-hidden />
          <p className="font-semibold">{error ? strings.generationFailed : strings.emptyTitle}</p>
          <p className="text-xs text-muted-foreground" role={error ? 'alert' : undefined}>{error || strings.emptyHint}</p>
        </CenteredContent>
      );
    }

    return (
      <div className="min-h-0 flex-1 overflow-auto" role="region" aria-label={strings.markdownPreview} tabIndex={0}>
        {error && <MessageBar type="error">{error}</MessageBar>}
        {viewMode === 'preview'
          ? <MarkdownView markdown={markdown} />
          : <pre className="px-4 py-2 font-mono text-[13px] whitespace-pre-wrap wrap-anywhere">{markdown}</pre>}
      </div>
    );
  }

  return (
    <WorkspacePanel ref={panel} headingId="config-markdown-heading" title={strings.configMarkdown} icon={<ListIcon />}>
      <PanelContent>
        <div
          className="flex min-h-10 shrink-0 items-center gap-1 border-b bg-page px-2 py-1"
          role="group"
          aria-label={strings.markdownViewMode}
        >
          {renderViewButton('preview', strings.previewView, <EyeIcon />)}
          {renderViewButton('source', strings.sourceView, <CodeIcon />)}
        </div>
        {renderContent()}
        {copyResult && (
          <div
            className={cn('grid shrink-0 overflow-hidden', copyResult === 'success' && 'animate-hide-message')}
            onAnimationEnd={() => setCopyResult(undefined)}
          >
            <MessageBar type={copyResult}>{copyResult === 'success' ? strings.copied : strings.copyError}</MessageBar>
          </div>
        )}
      </PanelContent>
      <PanelFooter>
        <Button disabled={!markdown} onClick={() => { void copyMarkdown(); }}><CopyIcon />{strings.copy}</Button>
        {markdown ? (
          <Button asChild>
            <a download="inforiver-config.md" href={`data:text/markdown;charset=utf-8,${encodeURIComponent(markdown)}`}>
              <DownloadIcon />{strings.download}
            </a>
          </Button>
        ) : (
          <Button disabled><DownloadIcon />{strings.download}</Button>
        )}
      </PanelFooter>
    </WorkspacePanel>
  );
}
