export type ProviderId = 'default' | 'openai' | 'azure-openai' | 'hugging-face' | 'custom';
export type CustomProtocol = 'openai-compatible' | 'anthropic';

// Saved in the browser, do not rename
export interface ProviderSettings {
  provider: ProviderId;
  apiKey: string;
  model: string;
  endpoint: string;
  deployment: string;
  apiVersion: string;
  baseUrl: string;
  customProtocol: CustomProtocol;
}

export type ProviderField = Exclude<keyof ProviderSettings, 'provider'>;
export type UrlError = 'invalidUrl' | 'httpsRequired';

export interface Provider {
  id: ProviderId;
  label: string;
  fields: readonly ProviderField[];
  optionalFields?: readonly ProviderField[];
  defaultBaseUrl?: string;
}

export type ModelTask =
  | { type: 'writeBrief'; visualOutline: string }
  | { type: 'testConnection' };

export interface ChatMessage {
  role: 'system' | 'user';
  content: string;
}

export type ModelErrorKind =
  | 'missingSettings'
  | 'defaultModelUnavailable'
  | 'invalidUrl'
  | 'unauthorized'
  | 'forbidden'
  | 'notFound'
  | 'rateLimited'
  | 'contextTooLarge'
  | 'requestRejected'
  | 'serverError'
  | 'providerTimeout'
  | 'network'
  | 'emptyResponse'
  | 'reasoningOnlyResponse'
  | 'aborted';
