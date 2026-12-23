import { MessageBar, MessageBarBody, makeStyles, type MessageBarIntent } from '@fluentui/react-components';
import type { ReactNode } from 'react';

const useStyles = makeStyles({
  bar: { minWidth: 0, maxWidth: '100%' },
  body: { minWidth: 0, whiteSpace: 'normal', overflowWrap: 'anywhere' },
});

interface AppMessageBarProps {
  intent: MessageBarIntent;
  children: ReactNode;
}

export function AppMessageBar({ intent, children }: AppMessageBarProps) {
  const styles = useStyles();

  return (
    <MessageBar intent={intent} layout="multiline" className={styles.bar}>
      <MessageBarBody className={styles.body}>{children}</MessageBarBody>
    </MessageBar>
  );
}
