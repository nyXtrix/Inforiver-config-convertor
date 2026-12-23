export type llmProviderId = 'default' | 'openai' | 'azure-openai' | 'hugging-face' | 'custom';
export type llmCustomProtocol = 'openai-compatible' | 'anthropic';

export interface llmProviderSettings {
  provider: llmProviderId;
  apiKey: string;
  model: string;
  endpoint: string;
  deployment: string;
  apiVersion: string;
  baseUrl: string;
  customProtocol: llmCustomProtocol;
}

export type llmSettingField = Exclude<keyof llmProviderSettings, 'provider'>;
export type ServiceUrlError = 'invalidUrl' | 'httpsRequired';

export interface llmProviderDefinition {
  id: llmProviderId;
  label: string;
  fields: readonly llmSettingField[];
  optionalFields?: readonly llmSettingField[];
  defaultBaseUrl?: string;
}

export interface llmChatMessage {
  role: 'system' | 'user';
  content: string;
}

export type llmErrorKind =
  | 'missingSettings'
  | 'defaultModelUnavailable'
  | 'invalidUrl'
  | 'providerOriginNotAllowed'
  | 'unauthorized'
  | 'forbidden'
  | 'notFound'
  | 'rateLimited'
  | 'contextTooLarge'
  | 'requestRejected'
  | 'serverError'
  | 'network'
  | 'emptyResponse'
  | 'reasoningOnlyResponse'
  | 'aborted';
