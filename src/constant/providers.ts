import type { Provider, ProviderField, ProviderSettings } from '../types/provider.types';
import strings from './en-us.json';

export const modelApiPath = '/api/model';

export const providers: readonly Provider[] = [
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

export const defaultProviderSettings: ProviderSettings = {
  provider: 'default',
  apiKey: '',
  model: '',
  endpoint: '',
  deployment: '',
  apiVersion: '2024-10-21',
  baseUrl: '',
  customProtocol: 'openai-compatible',
};

export const urlFields: ReadonlySet<ProviderField> = new Set(['endpoint', 'baseUrl']);
