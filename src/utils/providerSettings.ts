import { defaultProviderSettings, providers } from '../constant/providers';
import type { Provider, ProviderField, ProviderId, ProviderSettings, UrlError } from '../types/provider.types';
import { isObject } from './json';

const localHosts = new Set(['localhost', '127.0.0.1', '[::1]']);

export function isProviderId(value: unknown): value is ProviderId {
  return providers.some(({ id }) => id === value);
}

export function getProvider(id: ProviderId): Provider {
  const provider = providers.find((item) => item.id === id);
  if (!provider) throw new Error(`Unknown provider: ${id}`);
  return provider;
}

export function isProviderSettings(value: unknown): value is ProviderSettings {
  return isObject(value)
    && isProviderId(value.provider)
    && Object.keys(defaultProviderSettings).every((key) => typeof value[key] === 'string')
    && (value.customProtocol === 'openai-compatible' || value.customProtocol === 'anthropic');
}

export function getUrlError(value: string): UrlError | undefined {
  let url: URL;
  try {
    url = new URL(value.trim());
  } catch {
    return 'invalidUrl';
  }
  if (url.username || url.password) return 'invalidUrl';
  if (url.protocol === 'https:') return undefined;
  if (url.protocol === 'http:' && localHosts.has(url.hostname)) return undefined;
  return 'httpsRequired';
}

function isFieldRequired(provider: Provider, settings: ProviderSettings, field: ProviderField) {
  const needsAnthropicKey = provider.id === 'custom' && settings.customProtocol === 'anthropic' && field === 'apiKey';
  return needsAnthropicKey || !provider.optionalFields?.includes(field);
}

export function getMissingFields(settings: ProviderSettings): ProviderField[] {
  const provider = getProvider(settings.provider);
  return provider.fields.filter((field) => isFieldRequired(provider, settings, field) && !settings[field].trim());
}
