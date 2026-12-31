import strings from '../constant/en-us.json';
import { modelApiPath, urlFields } from '../constant/providers';
import type { ModelErrorKind, ModelTask, ProviderSettings } from '../types/provider.types';
import { isObject, readText } from '../utils/json';
import { getMissingFields, getProvider, getUrlError } from '../utils/providerSettings';

// Reply defined in SKILL.md
const unsupportedReplyPattern = /^[`*\s]*UNSUPPORTED_VISUAL\b/;

const errorKindByStatus: Partial<Record<number, ModelErrorKind>> = {
  401: 'unauthorized',
  403: 'forbidden',
  404: 'notFound',
  413: 'contextTooLarge',
  429: 'rateLimited',
  504: 'providerTimeout',
};

const errorMessages: Record<ModelErrorKind, string> = {
  missingSettings: strings.llmMissingSettings,
  defaultModelUnavailable: strings.defaultModelUnavailable,
  invalidUrl: strings.llmInvalidUrl,
  unauthorized: strings.llmUnauthorized,
  forbidden: strings.llmForbidden,
  notFound: strings.llmNotFound,
  rateLimited: strings.llmRateLimited,
  contextTooLarge: strings.llmContextTooLarge,
  requestRejected: strings.llmRequestRejected,
  serverError: strings.llmServerError,
  providerTimeout: strings.llmProviderTimeout,
  network: strings.llmNetwork,
  emptyResponse: strings.llmEmptyResponse,
  reasoningOnlyResponse: strings.llmReasoningOnlyResponse,
  aborted: strings.llmAborted,
};

export class ModelRequestError extends Error {
  constructor(readonly kind: ModelErrorKind, readonly status?: number) {
    super(errorMessages[kind]);
    this.name = 'ModelRequestError';
  }
}

function checkSettings(settings: ProviderSettings) {
  if (getMissingFields(settings).length) throw new ModelRequestError('missingSettings');
  const hasInvalidUrl = getProvider(settings.provider).fields
    .some((field) => urlFields.has(field) && getUrlError(settings[field]));
  if (hasInvalidUrl) throw new ModelRequestError('invalidUrl');
}

function getErrorKind(status: number): ModelErrorKind {
  return errorKindByStatus[status] ?? (status >= 500 ? 'serverError' : 'requestRejected');
}

function joinReplyParts(content: unknown): string {
  if (typeof content === 'string') return content;
  if (!Array.isArray(content)) return '';
  return content.map((part) => readText(part, 'text')).join('');
}

function readReply(response: unknown): string {
  if (!isObject(response)) return '';
  if (Array.isArray(response.content)) {
    return joinReplyParts(response.content.filter((part) => readText(part, 'type') === 'text'));
  }

  const firstChoice: unknown = Array.isArray(response.choices) ? response.choices[0] : undefined;
  const message = isObject(firstChoice) && isObject(firstChoice.message) ? firstChoice.message : {};
  const reply = joinReplyParts(message.content);
  if (!reply.trim() && readText(message, 'reasoning').trim()) throw new ModelRequestError('reasoningOnlyResponse');
  return reply;
}

async function askModel(settings: ProviderSettings, task: ModelTask, signal?: AbortSignal): Promise<string> {
  checkSettings(settings);

  let response: Response;
  try {
    response = await fetch(modelApiPath, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        // Never send saved keys to the default model
        settings: settings.provider === 'default' ? { provider: 'default' } : settings,
        task,
      }),
      signal,
    });
  } catch {
    throw new ModelRequestError(signal?.aborted ? 'aborted' : 'network');
  }

  if (settings.provider === 'default' && response.headers.has('X-Default-Model-Unconfigured')) {
    throw new ModelRequestError('defaultModelUnavailable', response.status);
  }
  if (!response.ok) throw new ModelRequestError(getErrorKind(response.status), response.status);

  let body: unknown;
  try {
    body = await response.json();
  } catch {
    throw new ModelRequestError(signal?.aborted ? 'aborted' : 'emptyResponse');
  }

  const reply = readReply(body);
  if (!reply.trim()) throw new ModelRequestError('emptyResponse');
  return reply;
}

function removeCodeFence(markdown: string) {
  const match = /^```(?:markdown|md)?[ \t]*\r?\n([\s\S]*?)\r?\n```\s*$/i.exec(markdown.trim());
  return (match?.[1] ?? markdown).trim();
}

export async function generateMarkdown(
  settings: ProviderSettings,
  visualOutline: string,
  signal?: AbortSignal,
): Promise<string | undefined> {
  const reply = await askModel(settings, { type: 'writeBrief', visualOutline }, signal);
  const markdown = removeCodeFence(reply);
  return unsupportedReplyPattern.test(markdown) ? undefined : markdown;
}

export async function testConnection(settings: ProviderSettings, signal?: AbortSignal): Promise<void> {
  await askModel(settings, { type: 'testConnection' }, signal);
}
