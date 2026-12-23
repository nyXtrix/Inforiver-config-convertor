import { makeStyles, tokens } from '@fluentui/react-components';

export const useConfigJsonEditorStyles = makeStyles({
  headerActions: { display: 'flex', alignItems: 'center', gap: tokens.spacingHorizontalXS },
  editor: {
    height: '100%',
    '& .cm-foldGutter .cm-gutterElement': {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      width: '28px',
      padding: 0,
      '@media (max-width: 480px)': { width: '22px' },
    },
    '& .cm-foldGutter .cm-foldMarker': {
      display: 'inline-flex',
      width: '20px',
      height: '20px',
      padding: 0,
      borderRadius: tokens.borderRadiusSmall,
      color: tokens.colorNeutralForeground2,
      cursor: 'pointer',
      transitionProperty: 'transform',
      transitionDuration: tokens.durationFaster,
      ':hover': { color: tokens.colorBrandForeground1, backgroundColor: tokens.colorSubtleBackgroundHover },
      '@media (max-width: 480px)': { width: '16px', height: '16px' },
    },
    '& .cm-foldGutter .cm-foldMarker-closed': { transform: 'rotate(-90deg)' },
    '& .cm-foldMarker svg': { width: '100%', height: '100%' },
    '& .cm-scroller::-webkit-scrollbar': { width: '6px', height: '6px' },
    '& .cm-scroller::-webkit-scrollbar-track': { backgroundColor: 'transparent' },
    '& .cm-scroller::-webkit-scrollbar-corner': { backgroundColor: 'transparent' },
    '& .cm-scroller::-webkit-scrollbar-thumb': {
      backgroundColor: tokens.colorNeutralStroke1,
      borderRadius: tokens.borderRadiusCircular,
    },
    '& .cm-scroller::-webkit-scrollbar-thumb:hover': { backgroundColor: tokens.colorNeutralStroke1Hover },
    // Firefox has no ::-webkit-scrollbar; fall back to the standard thin scrollbar.
    '@supports not selector(::-webkit-scrollbar)': {
      '& .cm-scroller': { scrollbarWidth: 'thin', scrollbarColor: `${tokens.colorNeutralStroke1} transparent` },
    },
  },
});
