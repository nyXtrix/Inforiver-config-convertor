import { makeStyles, tokens } from '@fluentui/react-components';

export const useOnboardingTourStyles = makeStyles({
  surface: { maxWidth: 'min(520px, calc(100vw - 32px))' },
  titleAction: { alignSelf: 'center' },
  stepCount: {
    marginBlockEnd: `calc(${tokens.spacingVerticalS} * -1)`,
    color: tokens.colorBrandForeground1,
    textTransform: 'uppercase',
    letterSpacing: '0.04em',
  },
  content: {
    display: 'grid',
    justifyItems: 'center',
    gap: tokens.spacingVerticalM,
    paddingBlock: tokens.spacingVerticalM,
    textAlign: 'center',
  },
  iconTile: {
    display: 'grid',
    placeItems: 'center',
    width: '64px',
    height: '64px',
    borderRadius: tokens.borderRadiusCircular,
    color: tokens.colorBrandForeground1,
    backgroundColor: tokens.colorBrandBackground2,
  },
  stepTitle: { margin: 0 },
  stepText: { color: tokens.colorNeutralForeground2, maxWidth: '44ch', textAlign: 'center' },
  dots: {
    display: 'flex',
    gap: tokens.spacingHorizontalXS,
    margin: 0,
    padding: 0,
    listStyleType: 'none',
  },
  dot: {
    width: '8px',
    height: '8px',
    borderRadius: tokens.borderRadiusCircular,
    backgroundColor: tokens.colorNeutralStroke1,
    transitionProperty: 'width, background-color',
    transitionDuration: tokens.durationNormal,
  },
  activeDot: { width: '20px', backgroundColor: tokens.colorBrandBackground },
  actions: { justifyContent: 'space-between', width: '100%' },
  hidden: { visibility: 'hidden' },
});
