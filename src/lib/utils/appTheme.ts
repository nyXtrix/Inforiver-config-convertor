import { webDarkTheme, webLightTheme } from '@fluentui/react-components';
import { useSyncExternalStore } from 'react';

import type { ThemePreference } from '../../types/utils.types';

export const defaultThemePreference: ThemePreference = 'light';

const darkMode = '(prefers-color-scheme: dark)';

function subscribeToColorScheme(onChange: () => void) {
  const query = window.matchMedia(darkMode);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
}

function getSystemDarkMode() {
  return window.matchMedia(darkMode).matches;
}

export function useAppTheme(preference: ThemePreference) {
  const systemDark = useSyncExternalStore(subscribeToColorScheme, getSystemDarkMode);
  return preference === 'dark' || (preference === 'system' && systemDark) ? webDarkTheme : webLightTheme;
}
