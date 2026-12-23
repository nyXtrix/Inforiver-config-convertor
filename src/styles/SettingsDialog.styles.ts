import { makeStyles, tokens } from '@fluentui/react-components';

export const useSettingsDialogStyles = makeStyles({
  content: {
    display: 'grid',
    gridTemplateColumns: 'minmax(0, 1fr)',
    gap: tokens.spacingVerticalM,
  },
  tabs: { flexWrap: 'wrap' },
  hiddenPanel: { display: 'none' },
  panel: {
    display: 'grid',
    gridTemplateColumns: 'minmax(0, 1fr)',
    gap: tokens.spacingVerticalM,
    paddingBlock: tokens.spacingVerticalS,
  },
});
