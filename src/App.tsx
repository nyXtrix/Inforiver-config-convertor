import { Button, FluentProvider, Tooltip, webDarkTheme } from '@fluentui/react-components';
import { QuestionCircleRegular, SettingsRegular } from '@fluentui/react-icons';
import { useEffect, useState } from 'react';
import { AppLayout } from './components/layout/AppLayout';
import strings from './constant/en-us.json';
import { ConfigConverter } from './features/config-converter/ConfigConverter';
import { OnboardingTour } from './features/onboarding/OnboardingTour';
import { SettingsDialog } from './features/settings/SettingsDialog';
import { defaultAppSettings, loadSettings, saveSettings } from './lib/utils/settingsStorage';
import { useAppTheme } from './lib/utils/appTheme';
import { isTourCompleted, markTourCompleted } from './lib/utils/tourStorage';
import { useAppStyles } from './styles/App.styles';
import type { AppSettings } from './types/utils.types';

export function App() {
  const styles = useAppStyles();
  const [settings, setSettings] = useState<AppSettings>(defaultAppSettings);
  const [storageError, setStorageError] = useState('');
  const [isTourOpen, setIsTourOpen] = useState(() => !isTourCompleted());
  const theme = useAppTheme(settings.theme);

  useEffect(() => {
    const loaded = loadSettings();
    setSettings(loaded.settings);
    setStorageError(loaded.warning ? strings[loaded.warning] : '');
  }, []);

  function handleSave(next: AppSettings) {
    try {
      saveSettings(next);
      setSettings(next);
      setStorageError('');
      return true;
    } catch (error) {
      console.error(strings.storageSaveError, error);
      setStorageError(strings.storageSaveError);
      return false;
    }
  }

  function closeTour() {
    markTourCompleted();
    setIsTourOpen(false);
  }

  return (
    <FluentProvider theme={theme}>
      <AppLayout headerActions={(
        <div className={styles.headerActions}>
          <Tooltip content={strings.tourOpen} relationship="label">
            <Button appearance="subtle" icon={<QuestionCircleRegular />} onClick={() => setIsTourOpen(true)} />
          </Tooltip>
          <SettingsDialog settings={settings} storageError={storageError} onSave={handleSave} trigger={(
            <Tooltip content={strings.settings} relationship="label">
              <Button appearance="subtle" icon={<SettingsRegular />} />
            </Tooltip>
          )} />
        </div>
      )}>
        <ConfigConverter colorScheme={theme === webDarkTheme ? 'dark' : 'light'} llmSettings={settings.llm} />
      </AppLayout>
      <OnboardingTour open={isTourOpen} onClose={closeTour} />
    </FluentProvider>
  );
}
