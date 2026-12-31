import { defaultProviderSettings } from '../constant/providers';
import type { ProviderSettings } from '../types/provider.types';
import { isObject } from './json';
import { isProviderId } from './providerSettings';

export type ColorScheme = 'light' | 'dark';
export type ThemePreference = ColorScheme | 'system';

export interface AppSettings {
  llm: ProviderSettings;
  rememberKey: boolean;
  theme: ThemePreference;
}

// Do not rename, users would lose saved settings
const settingsKey = 'inforiver-config-converter:settings';
const tourKey = 'inforiver-config-converter:tour';
const tourCompleted = 'completed';

export const defaultAppSettings: AppSettings = {
  llm: defaultProviderSettings,
  rememberKey: false,
  theme: 'light',
};

export interface LoadedSettings {
  settings: AppSettings;
  warning: '' | 'storageLoadError';
}

function textOrDefault(value: unknown, defaultText: string) {
  return typeof value === 'string' ? value : defaultText;
}

function isTheme(value: unknown): value is ThemePreference {
  return value === 'dark' || value === 'system' || value === 'light';
}

export function loadSettings(): LoadedSettings {
  try {
    const savedText = localStorage.getItem(settingsKey);
    if (!savedText) return { settings: defaultAppSettings, warning: '' };

    const saved: unknown = JSON.parse(savedText);
    if (!isObject(saved) || !isObject(saved.llm)) return { settings: defaultAppSettings, warning: 'storageLoadError' };

    const { llm } = saved;
    const providerSettings: ProviderSettings = {
      provider: isProviderId(llm.provider) ? llm.provider : defaultProviderSettings.provider,
      apiKey: textOrDefault(llm.apiKey, ''),
      model: textOrDefault(llm.model, ''),
      endpoint: textOrDefault(llm.endpoint, ''),
      deployment: textOrDefault(llm.deployment, ''),
      apiVersion: textOrDefault(llm.apiVersion, defaultProviderSettings.apiVersion),
      baseUrl: textOrDefault(llm.baseUrl, ''),
      customProtocol: llm.customProtocol === 'anthropic' ? 'anthropic' : 'openai-compatible',
    };
    return {
      settings: {
        llm: providerSettings,
        rememberKey: saved.rememberKey === true,
        theme: isTheme(saved.theme) ? saved.theme : defaultAppSettings.theme,
      },
      warning: '',
    };
  } catch {
    return { settings: defaultAppSettings, warning: 'storageLoadError' };
  }
}

export function saveSettings(settings: AppSettings) {
  if (settings.llm.provider === 'default') {
    const settingsWithoutKey = { ...settings, llm: defaultProviderSettings, rememberKey: false };
    localStorage.setItem(settingsKey, JSON.stringify(settingsWithoutKey));
  } else if (settings.rememberKey) {
    localStorage.setItem(settingsKey, JSON.stringify(settings));
  } else {
    localStorage.removeItem(settingsKey);
  }
}

export function isTourCompleted(): boolean {
  try {
    return localStorage.getItem(tourKey) === tourCompleted;
  } catch {
    return false;
  }
}

export function markTourCompleted() {
  try {
    localStorage.setItem(tourKey, tourCompleted);
  } catch {
    // Storage can be blocked in private mode
  }
}
