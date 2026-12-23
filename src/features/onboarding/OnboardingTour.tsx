import {
  Button, Dialog, DialogActions, DialogBody, DialogContent, DialogSurface, DialogTitle,
  Text, Title3, mergeClasses,
} from '@fluentui/react-components';
import {
  ArrowUploadRegular, DismissRegular, DocumentTextRegular, SettingsRegular, SparkleRegular,
} from '@fluentui/react-icons';
import { useState, type ReactElement } from 'react';
import strings from '../../constant/en-us.json';
import { useOnboardingTourStyles } from '../../styles/OnboardingTour.styles';
import type { OnboardingTourProps } from '../../types/utils.types';

interface TourStep {
  icon: ReactElement;
  title: string;
  text: string;
}

const steps: readonly TourStep[] = [
  { icon: <SparkleRegular fontSize={32} />, title: strings.tourWelcomeTitle, text: strings.tourWelcomeText },
  { icon: <ArrowUploadRegular fontSize={32} />, title: strings.tourImportTitle, text: strings.tourImportText },
  { icon: <SettingsRegular fontSize={32} />, title: strings.tourProviderTitle, text: strings.tourProviderText },
  { icon: <DocumentTextRegular fontSize={32} />, title: strings.tourConvertTitle, text: strings.tourConvertText },
];

export function OnboardingTour({ open, onClose }: OnboardingTourProps) {
  const styles = useOnboardingTourStyles();
  const [index, setIndex] = useState(0);
  const step = steps[index];
  const isFirst = index === 0;
  const isLast = index === steps.length - 1;

  function close() {
    onClose();
    setIndex(0);
  }

  return (
    <Dialog open={open} onOpenChange={(_, data) => { if (!data.open) close(); }}>
      <DialogSurface className={styles.surface} aria-describedby="tour-step-text">
        <DialogBody>
          <DialogTitle
            action={{
              className: styles.titleAction,
              children: <Button appearance="subtle" icon={<DismissRegular />} aria-label={strings.tourClose} onClick={close} />,
            }}
          >
            {strings.tourTitle}
          </DialogTitle>
          <DialogContent className={styles.content} aria-live="polite">
            <div className={styles.iconTile} aria-hidden>{step.icon}</div>
            <Text size={200} weight="semibold" className={styles.stepCount}>
              {strings.tourStepCount.replace('{current}', String(index + 1)).replace('{total}', String(steps.length))}
            </Text>
            <Title3 as="h3" className={styles.stepTitle}>{step.title}</Title3>
            <Text id="tour-step-text" className={styles.stepText}>{step.text}</Text>
            <ol className={styles.dots} aria-hidden>
              {steps.map((item, dotIndex) => (
                <li key={item.title} className={mergeClasses(styles.dot, dotIndex === index && styles.activeDot)} />
              ))}
            </ol>
          </DialogContent>
          <DialogActions className={styles.actions} fluid>
            <Button className={mergeClasses(isFirst && styles.hidden)} disabled={isFirst} onClick={() => setIndex(index - 1)}>
              {strings.tourBack}
            </Button>
            {isLast
              ? <Button appearance="primary" onClick={close}>{strings.tourComplete}</Button>
              : <Button appearance="primary" onClick={() => setIndex(index + 1)}>{strings.tourNext}</Button>}
          </DialogActions>
        </DialogBody>
      </DialogSurface>
    </Dialog>
  );
}
