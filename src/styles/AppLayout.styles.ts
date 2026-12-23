import { makeStyles, tokens } from '@fluentui/react-components';

const workspace = {
  maxWidth: '1800px',
  marginInline: 'auto',
  paddingInline: 'clamp(16px, 2.5vw, 48px)',
};

export const useAppLayoutStyles = makeStyles({
  app: {
    minHeight: '100vh',
    backgroundColor: tokens.colorNeutralBackground2,
    color: tokens.colorNeutralForeground1,
  },
  header: {
    backgroundColor: tokens.colorNeutralBackground1,
    borderBottom: `1px solid ${tokens.colorNeutralStroke2}`,
  },
  headerContent: {
    ...workspace,
    paddingBlock: tokens.spacingVerticalM,
    display: 'grid',
    gridTemplateColumns: 'minmax(0, 1fr) auto',
    alignItems: 'center',
    gap: tokens.spacingHorizontalS,
  },
  brand: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: tokens.spacingHorizontalS,
    minWidth: 0,
  },
  brandName: {
    display: 'flex',
    alignItems: 'center',
    gap: tokens.spacingHorizontalS,
    minWidth: 0,
    overflowWrap: 'anywhere',
  },
  appIcon: { color: tokens.colorBrandForeground1, flexShrink: 0 },
  appTitle: {
    margin: 0,
    fontSize: 'clamp(16px, calc(12px + 1.4vw), 18px)',
    fontWeight: tokens.fontWeightSemibold,
    lineHeight: 1.2,
  },
  main: {
    ...workspace,
    paddingBlock: tokens.spacingVerticalXXL,
    display: 'grid',
    gridTemplateColumns: 'minmax(0, 1fr)',
    gap: tokens.spacingVerticalL,
    '@media (max-width: 480px)': { paddingBlock: tokens.spacingVerticalL },
  },
});
