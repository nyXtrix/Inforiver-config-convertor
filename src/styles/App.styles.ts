import { makeStyles, tokens } from '@fluentui/react-components';

export const useAppStyles = makeStyles({
  headerActions: {
    display: 'flex',
    alignItems: 'center',
    gap: tokens.spacingHorizontalXS,
  },
});
