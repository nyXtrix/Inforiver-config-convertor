import { DocumentTableRegular } from '@fluentui/react-icons';
import strings from '../../constant/en-us.json';
import { useAppLayoutStyles } from '../../styles/AppLayout.styles';
import type { AppLayoutProps } from '../../types/utils.types';

export function AppLayout({ headerActions, children }: AppLayoutProps) {
  const styles = useAppLayoutStyles();

  return (
    <div className={styles.app}>
      <header className={styles.header}>
        <div className={styles.headerContent}>
          <div className={styles.brand}>
            <div className={styles.brandName}>
              <DocumentTableRegular fontSize={24} className={styles.appIcon} aria-hidden />
              <h1 className={styles.appTitle}>{strings.appTitle}</h1>
            </div>
          </div>
          {headerActions}
        </div>
      </header>
      <main className={styles.main}>{children}</main>
    </div>
  );
}
