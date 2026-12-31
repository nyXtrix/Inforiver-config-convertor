import { CircleHelpIcon } from 'lucide-react';
import { useEffect, useLayoutEffect, useState, useSyncExternalStore } from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { IconButton } from '@/components/ui/IconButton';
import { TooltipProvider } from '@/components/ui/Tooltip';
import strings from '@/constant/en-us.json';
import { ConfigConverter } from '@/features/config-converter/ConfigConverter';
import { OnboardingTour } from '@/features/onboarding/OnboardingTour';
import { SettingsDialog } from '@/features/settings/SettingsDialog';
import {
  defaultAppSettings, isTourCompleted, loadSettings, markTourCompleted, saveSettings,
  type AppSettings, type ColorScheme, type ThemePreference,
} from '@/utils/storage';

const darkModeQuery = '(prefers-color-scheme: dark)';

function subscribeToDeviceTheme(onChange: () => void) {
  const query = window.matchMedia(darkModeQuery);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
}

function isDeviceDark() {
  return window.matchMedia(darkModeQuery).matches;
}

function useTheme(preference: ThemePreference): ColorScheme {
  const isDark = useSyncExternalStore(subscribeToDeviceTheme, isDeviceDark);
  const deviceTheme = isDark ? 'dark' : 'light';
  const colorScheme = preference === 'system' ? deviceTheme : preference;

  useLayoutEffect(() => {
    document.documentElement.classList.toggle('dark', colorScheme === 'dark');
  }, [colorScheme]);

  return colorScheme;
}

export function App() {
  const [settings, setSettings] = useState<AppSettings>(defaultAppSettings);
  const [storageError, setStorageError] = useState('');
  const [isTourOpen, setIsTourOpen] = useState(() => !isTourCompleted());
  const colorScheme = useTheme(settings.theme);

  useEffect(() => {
    const loaded = loadSettings();
    setSettings(loaded.settings);
    setStorageError(loaded.warning ? strings[loaded.warning] : '');
  }, []);

  function handleSave(newSettings: AppSettings) {
    try {
      saveSettings(newSettings);
      setSettings(newSettings);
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
    <TooltipProvider>
      <AppLayout headerActions={(
        <>
          <IconButton label={strings.tourOpen} onClick={() => setIsTourOpen(true)}><CircleHelpIcon /></IconButton>
          <SettingsDialog settings={settings} storageError={storageError} onSave={handleSave} />
        </>
      )}>
        <ConfigConverter colorScheme={colorScheme} providerSettings={settings.llm} />
      </AppLayout>
      <OnboardingTour open={isTourOpen} onClose={closeTour} />
    </TooltipProvider>
  );
}
