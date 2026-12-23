import { Card, Subtitle1 } from '@fluentui/react-components';
import { useWorkspacePanelStyles } from '../../styles/WorkspacePanel.styles';
import type { WorkspacePanelProps } from '../../types/utils.types';

export function WorkspacePanel({ headingId, title, icon, headerActions, children }: WorkspacePanelProps) {
  const styles = useWorkspacePanelStyles();

  return (
    <Card role="region" aria-labelledby={headingId} className={styles.card}>
      <div className={styles.header}>
        <Subtitle1 as="h2" id={headingId} className={styles.heading}>
          <span className={styles.headingIcon} aria-hidden="true">{icon}</span>
          {title}
        </Subtitle1>
        {headerActions}
      </div>
      {children}
    </Card>
  );
}
