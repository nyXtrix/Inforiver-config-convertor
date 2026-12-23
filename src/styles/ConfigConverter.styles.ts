import { makeStyles, tokens } from '@fluentui/react-components';

export const useConfigConverterStyles = makeStyles({
  panes: {
    display: 'grid',
    gridTemplateColumns: 'minmax(0, 1fr)',
    gap: tokens.spacingHorizontalL,
    '@media (min-width: 900px)': {
      gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
      height: 'clamp(440px, calc(100dvh - 144px), 900px)',
    },
  },
});
