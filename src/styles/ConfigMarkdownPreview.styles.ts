import { makeStyles, tokens } from '@fluentui/react-components';

export const useConfigMarkdownPreviewStyles = makeStyles({
  // The list glyph has more internal padding than the Code icon.
  headingIcon: { transform: 'scale(1.28)' },
  empty: {
    display: 'grid',
    alignContent: 'center',
    justifyItems: 'center',
    padding: tokens.spacingHorizontalM,
    textAlign: 'center',
    gap: tokens.spacingVerticalS,
    color: tokens.colorNeutralForeground2,
  },
  panel: { overflow: 'auto' },
  viewToggle: { marginInlineStart: 'auto' },
  viewIcon: { fontSize: '16px' },
  copyFeedback: {
    display: 'grid',
    flexShrink: 0,
    gridTemplateRows: 'minmax(0, 1fr)',
    overflow: 'hidden',
  },
  dismissCopyFeedback: {
    animationName: {
      to: { gridTemplateRows: 'minmax(0, 0fr)', opacity: 0, transform: 'translateY(12px)' },
    },
    animationDuration: tokens.durationUltraSlow,
    animationTimingFunction: tokens.curveEasyEase,
    animationFillMode: 'forwards',
    '@media (prefers-reduced-motion: reduce)': { animationDuration: '1ms' },
  },
  prompt: {
    margin: 0,
    paddingBlock: tokens.spacingVerticalS,
    paddingInline: tokens.spacingHorizontalM,
    whiteSpace: 'pre-wrap',
    overflowWrap: 'anywhere',
    fontFamily: tokens.fontFamilyMonospace,
    fontSize: tokens.fontSizeBase300,
    lineHeight: tokens.lineHeightBase400,
  },
});
