import type {
  llmProviderDefinition,
  llmProviderId,
  llmProviderSettings,
  llmSettingField,
  ServiceUrlError,
} from '../../types/llm.types';
import strings from '../../constant/en-us.json';

export const modelApiPath = '/api/model';

export const llmProviders: readonly llmProviderDefinition[] = [
  {
    id: 'default',
    label: strings.defaultProvider,
    fields: [],
  },
  {
    id: 'openai',
    label: 'OpenAI',
    fields: ['model', 'apiKey'],
    defaultBaseUrl: 'https://api.openai.com/v1',
  },
  {
    id: 'azure-openai',
    label: 'Azure OpenAI',
    fields: ['endpoint', 'deployment', 'apiVersion', 'apiKey'],
  },
  {
    id: 'hugging-face',
    label: 'Hugging Face',
    fields: ['model', 'apiKey'],
    defaultBaseUrl: 'https://router.huggingface.co/v1',
  },
  {
    id: 'custom',
    label: 'Custom',
    fields: ['baseUrl', 'customProtocol', 'model', 'apiKey'],
    optionalFields: ['apiKey'],
  },
];

export const defaultLlmSettings: llmProviderSettings = {
  provider: 'default',
  apiKey: '',
  model: '',
  endpoint: '',
  deployment: '',
  apiVersion: '2024-10-21',
  baseUrl: '',
  customProtocol: 'openai-compatible',
};

export const urlFields: ReadonlySet<llmSettingField> = new Set(['endpoint', 'baseUrl']);

const localHosts = new Set(['localhost', '127.0.0.1', '[::1]']);

export function isLlmProviderId(value: unknown): value is llmProviderId {
  return llmProviders.some(({ id }) => id === value);
}

export function getLlmProvider(id: llmProviderId): llmProviderDefinition {
  const provider = llmProviders.find(({ id: candidate }) => candidate === id);
  if (!provider) throw new Error(`Unknown LLM provider: ${id}`);
  return provider;
}

export function validateServiceUrl(value: string): ServiceUrlError | undefined {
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

export function getMissingFields(settings: llmProviderSettings): llmSettingField[] {
  const provider = getLlmProvider(settings.provider);
  return provider.fields.filter(
    (field) => {
      const anthropicNeedsKey = settings.provider === 'custom'
        && settings.customProtocol === 'anthropic'
        && field === 'apiKey';
      const isOptional = provider.optionalFields?.includes(field) && !anthropicNeedsKey;
      return !isOptional && !settings[field].trim();
    },
  );
}
