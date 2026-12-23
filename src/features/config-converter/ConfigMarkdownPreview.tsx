import { Button, Spinner, Tab, TabList, Text, Tooltip, mergeClasses } from '@fluentui/react-components';
import { AppMessageBar } from '../../components/shared/AppMessageBar';
import { ArrowDownloadRegular, CodeRegular, CopyRegular, DocumentTextRegular, TextBulletListSquareRegular } from '@fluentui/react-icons';
import { useEffect, useState } from 'react';
import { MarkdownView } from '../../components/shared/MarkdownView';
import { WorkspacePanel } from '../../components/shared/WorkspacePanel';
import strings from '../../constant/en-us.json';
import { useConfigMarkdownPreviewStyles } from '../../styles/ConfigMarkdownPreview.styles';
import { useWorkspacePanelStyles } from '../../styles/WorkspacePanel.styles';
import type { ConfigMarkdownPreviewProps, MarkdownViewMode } from '../../types/utils.types';

export function ConfigMarkdownPreview({ markdown, isGenerating, progress, error }: ConfigMarkdownPreviewProps) {
  const pane = useWorkspacePanelStyles();
  const styles = useConfigMarkdownPreviewStyles();
  const [viewMode, setViewMode] = useState<MarkdownViewMode>('preview');
  const [copyStatus, setCopyStatus] = useState<{
    intent: 'success' | 'error';
    message: string;
    isDismissing?: boolean;
  }>();

  useEffect(() => {
    setCopyStatus(undefined);
  }, [markdown]);

  useEffect(() => {
    if (copyStatus?.intent !== 'success' || copyStatus.isDismissing) return;

    const timer = setTimeout(() => {
      setCopyStatus((current) => current === copyStatus ? { ...current, isDismissing: true } : current);
    }, 2000);
    return () => clearTimeout(timer);
  }, [copyStatus]);

  async function copyMarkdown() {
    try {
      await navigator.clipboard.writeText(markdown);
      setCopyStatus({ intent: 'success', message: strings.copied });
    } catch (copyError) {
      console.error(strings.copyError, copyError);
      setCopyStatus({ intent: 'error', message: strings.copyError });
    }
  }

  return (
    <WorkspacePanel
      headingId="config-markdown-heading"
      title={strings.configMarkdown}
      icon={<TextBulletListSquareRegular fontSize={20} className={styles.headingIcon} />}
    >
      <div className={pane.frame}>
        <div className={pane.toolbar}>
          <Text size={200} className={pane.toolbarText}>{strings.markdownPreview}</Text>
          <TabList
            className={styles.viewToggle}
            size="small"
            selectedValue={viewMode}
            disabled={!markdown || isGenerating}
            aria-label={strings.markdownViewMode}
            onTabSelect={(_, { value }) => {
              if (value === 'preview' || value === 'source') setViewMode(value);
            }}
          >
            <Tooltip content={strings.previewView} relationship="label">
              <Tab
                value="preview"
                icon={
                  <svg className={styles.viewIcon} width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                    strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
                    <rect x="2.5" y="2.5" width="19" height="19" rx="3" />
                    <rect x="6.5" y="7" width="11" height="4" rx="0.75" />
                    <path d="M7 14.5h4.5M7 17.5h4.5" />
                    <rect x="14.5" y="14" width="3" height="3.5" rx="0.75" />
                  </svg>
                }
              />
            </Tooltip>
            <Tooltip content={strings.sourceView} relationship="label">
              <Tab value="source" icon={<CodeRegular className={styles.viewIcon} />} />
            </Tooltip>
          </TabList>
        </div>
        {isGenerating ? (
          <div className={mergeClasses(pane.viewport, styles.empty)} role="status">
            <Spinner label={progress.total > 1
              ? strings.generatingVisual.replace('{current}', String(progress.current)).replace('{total}', String(progress.total))
              : strings.generating} />
          </div>
        ) : markdown ? (
          <div className={mergeClasses(pane.viewport, styles.panel)} role="region" aria-label={strings.markdownPreview} tabIndex={0}>
            {error && (
              <AppMessageBar intent="error">{error}</AppMessageBar>
            )}
            {viewMode === 'preview' ? <MarkdownView markdown={markdown} /> : <pre className={styles.prompt}>{markdown}</pre>}
          </div>
        ) : (
          <div className={mergeClasses(pane.viewport, styles.empty)}>
            <DocumentTextRegular fontSize={40} aria-hidden />
            <Text weight="semibold">{error ? strings.generationFailed : strings.emptyTitle}</Text>
            <Text size={200}>{error || strings.emptyHint}</Text>
          </div>
        )}
        {copyStatus && (
          <div
            className={mergeClasses(styles.copyFeedback, copyStatus.isDismissing && styles.dismissCopyFeedback)}
            onAnimationEnd={(event) => {
              if (event.target === event.currentTarget && copyStatus.isDismissing) {
                setCopyStatus((current) => current === copyStatus ? undefined : current);
              }
            }}
          >
            <AppMessageBar intent={copyStatus.intent}>{copyStatus.message}</AppMessageBar>
          </div>
        )}
      </div>
      <div className={pane.actions}>
        <Button icon={<CopyRegular />} disabled={!markdown} onClick={() => { void copyMarkdown(); }}>
          {strings.copy}
        </Button>
        {markdown ? (
          <Button
            as="a"
            icon={<ArrowDownloadRegular />}
            download="inforiver-config.md"
            href={`data:text/markdown;charset=utf-8,${encodeURIComponent(markdown)}`}
          >
            {strings.download}
          </Button>
        ) : (
          <Button icon={<ArrowDownloadRegular />} disabled>{strings.download}</Button>
        )}
      </div>
    </WorkspacePanel>
  );
}
