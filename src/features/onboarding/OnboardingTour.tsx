import { cn } from 'cn';
import { FileTextIcon, ListChecksIcon, SettingsIcon, SparklesIcon, UploadIcon, type LucideIcon } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/Dialog';
import strings from '@/constant/en-us.json';
import type { OnboardingTourProps } from '@/types/component.types';

interface TourStep {
  Icon: LucideIcon;
  title: string;
  text: string;
}

const steps: readonly TourStep[] = [
  { Icon: SparklesIcon, title: strings.tourWelcomeTitle, text: strings.tourWelcomeText },
  { Icon: SettingsIcon, title: strings.tourProviderTitle, text: strings.tourProviderText },
  { Icon: UploadIcon, title: strings.tourImportTitle, text: strings.tourImportText },
  { Icon: ListChecksIcon, title: strings.tourVisualsTitle, text: strings.tourVisualsText },
  { Icon: FileTextIcon, title: strings.tourConvertTitle, text: strings.tourConvertText },
];

export function OnboardingTour({ open, onClose }: OnboardingTourProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const { Icon, title, text } = steps[stepIndex];
  const isFirstStep = stepIndex === 0;
  const isLastStep = stepIndex === steps.length - 1;
  const stepCount = strings.tourStepCount
    .replace('{current}', String(stepIndex + 1))
    .replace('{total}', String(steps.length));

  function close() {
    onClose();
    setStepIndex(0);
  }

  return (
    <Dialog open={open} onOpenChange={(isOpen) => { if (!isOpen) close(); }}>
      <DialogContent className="max-w-130" closeLabel={strings.tourClose} aria-describedby="tour-step-text">
        <DialogTitle>{strings.tourTitle}</DialogTitle>
        <div className="grid justify-items-center gap-3 py-3 text-center" aria-live="polite">
          <div className="grid size-16 place-items-center rounded-full bg-brand-muted text-brand" aria-hidden>
            <Icon className="size-8" strokeWidth={1.5} />
          </div>
          <p className="-mb-2 text-xs font-semibold tracking-wider text-brand uppercase">{stepCount}</p>
          <h3 className="text-2xl font-semibold">{title}</h3>
          <p id="tour-step-text" className="max-w-[44ch]">{text}</p>
          <ol className="flex gap-1" aria-hidden>
            {steps.map((step, index) => (
              <li
                key={step.title}
                className={cn('size-2 rounded-full bg-input transition-all', index === stepIndex && 'w-5 bg-primary')}
              />
            ))}
          </ol>
        </div>
        <div className="flex justify-between">
          <Button className={cn(isFirstStep && 'invisible')} onClick={() => setStepIndex(stepIndex - 1)}>
            {strings.tourBack}
          </Button>
          {isLastStep
            ? <Button variant="primary" onClick={close}>{strings.tourComplete}</Button>
            : <Button variant="primary" onClick={() => setStepIndex(stepIndex + 1)}>{strings.tourNext}</Button>}
        </div>
      </DialogContent>
    </Dialog>
  );
}
