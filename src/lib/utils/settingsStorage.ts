import type { llmProviderSettings } from '../../types/llm.types';
import { defaultLlmSettings, isLlmProviderId } from '../../services/llm/providerRegistry';
import type { AppSettings } from '../../types/utils.types';
import { defaultThemePreference } from './appTheme';

const storageKey = 'inforiver-config-converter:settings';

export const defaultAppSettings: AppSettings = {
  llm: defaultLlmSettings,
  rememberKey: false,
  theme: defaultThemePreference,
};

export interface LoadedSettings {
  settings: AppSettings;
  warning: '' | 'storageLoadError';
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readString(value: unknown, fallback: string) {
  return typeof value === 'string' ? value : fallback;
}

export function loadSettings(): LoadedSettings {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return { settings: defaultAppSettings, warning: '' };
    const stored: unknown = JSON.parse(raw);
    if (!isRecord(stored) || !isRecord(stored.llm)) {
      return { settings: defaultAppSettings, warning: 'storageLoadError' };
    }

    const theme = stored.theme === 'dark' || stored.theme === 'system' || stored.theme === 'light'
      ? stored.theme
      : defaultAppSettings.theme;
    const llm: llmProviderSettings = {
      provider: isLlmProviderId(stored.llm.provider) ? stored.llm.provider : defaultLlmSettings.provider,
      apiKey: readString(stored.llm.apiKey, ''),
      model: readString(stored.llm.model, ''),
      endpoint: readString(stored.llm.endpoint, ''),
      deployment: readString(stored.llm.deployment, ''),
      apiVersion: readString(stored.llm.apiVersion, defaultLlmSettings.apiVersion),
      baseUrl: readString(stored.llm.baseUrl, ''),
      customProtocol: stored.llm.customProtocol === 'anthropic' ? 'anthropic' : 'openai-compatible',
    };

    return {
      settings: {
        llm,
        rememberKey: stored.rememberKey === true,
        theme,
      },
      warning: '',
    };
  } catch {
    return { settings: defaultAppSettings, warning: 'storageLoadError' };
  }
}

export function saveSettings(settings: AppSettings) {
  if (settings.llm.provider === 'default') {
    localStorage.setItem(storageKey, JSON.stringify({
      ...settings,
      llm: { ...defaultLlmSettings, provider: 'default' },
      rememberKey: false,
    }));
  } else if (settings.rememberKey) {
    localStorage.setItem(storageKey, JSON.stringify(settings));
  } else {
    localStorage.removeItem(storageKey);
  }
}
