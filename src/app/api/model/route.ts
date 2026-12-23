import { getDefaultModelConfig } from '../../../server/defaultModelConfig';
import { fail, modelResponse, readModelRequest, validateModelRequest } from '../../../server/modelApi';
import { defaultLlmSettings, getLlmProvider, getMissingFields, isLlmProviderId, validateServiceUrl } from '../../../services/llm/providerRegistry';
import type { llmChatMessage, llmProviderSettings } from '../../../types/llm.types';

const providerTimeoutMs = 180_000;

function isSettings(value: unknown): value is llmProviderSettings {
  if (typeof value !== 'object' || value === null || !('provider' in value)
    || !isLlmProviderId(value.provider) || value.provider === 'default') return false;
  return Object.keys(defaultLlmSettings).every((key) => typeof Reflect.get(value, key) === 'string')
    && 'customProtocol' in value
    && (value.customProtocol === 'openai-compatible' || value.customProtocol === 'anthropic');
}

function isDefaultProvider(value: unknown) {
  return typeof value === 'object' && value !== null && 'provider' in value && value.provider === 'default';
}

function appendPath(url: URL, path: string) {
  url.pathname = `${url.pathname.replace(/\/+$/, '')}/${path}`;
  url.hash = '';
}

function buildRequest(settings: llmProviderSettings, url: URL, messages: llmChatMessage[]) {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  const apiKey = settings.apiKey.trim();
  if (settings.provider === 'azure-openai') {
    appendPath(url, `openai/deployments/${encodeURIComponent(settings.deployment.trim())}/chat/completions`);
    url.searchParams.set('api-version', settings.apiVersion.trim());
    headers['api-key'] = apiKey;
    return { headers, body: { messages } };
  }
  if (settings.provider === 'custom' && settings.customProtocol === 'anthropic') {
    appendPath(url, 'messages');
    headers['x-api-key'] = apiKey;
    headers['anthropic-version'] = '2023-06-01';
    const system = messages.filter(({ role }) => role === 'system').map(({ content }) => content).join('\n\n');
    return {
      headers,
      body: {
        model: settings.model.trim(),
        max_tokens: 4096,
        ...(system ? { system } : {}),
        messages: messages.filter(({ role }) => role === 'user'),
      },
    };
  }
  appendPath(url, 'chat/completions');
  if (apiKey) headers.Authorization = `Bearer ${apiKey}`;
  return { headers, body: { model: settings.model.trim(), messages } };
}

export async function POST(request: Request) {
  const invalid = validateModelRequest(request);
  if (invalid) return invalid;

  const payload = await readModelRequest(request);
  if (payload instanceof Response) return payload;
  const { settings, messages } = payload;

  if (isDefaultProvider(settings)) {
    const config = getDefaultModelConfig();
    if (config.missingVariable !== undefined) {
      return fail(503, `${config.missingVariable} is not configured.`, { 'X-Default-Model-Unconfigured': '1' });
    }
    const response = await forward(request, config.endpoint, {
      headers: { Authorization: `Bearer ${config.apiKey}`, 'Content-Type': 'application/json' },
      body: { model: config.modelId, messages },
    });
    // The user has no key to fix for Default, so report a rejected server key as a configuration problem.
    if (response.status === 401 || response.status === 403) {
      return fail(503, 'The default model key was rejected.', { 'X-Default-Model-Unconfigured': '1' });
    }
    return response;
  }

  if (!isSettings(settings) || getMissingFields(settings).length) {
    return fail(400, 'Provide valid provider settings.');
  }

  const customOrigin = settings.provider === 'azure-openai' || settings.provider === 'custom';
  const baseUrl = settings.provider === 'azure-openai' ? settings.endpoint
    : settings.provider === 'custom' ? settings.baseUrl
    : getLlmProvider(settings.provider).defaultBaseUrl;
  if (!baseUrl || validateServiceUrl(baseUrl)) {
    return fail(400, 'Provide a valid provider URL.');
  }
  const url = new URL(baseUrl.trim());
  const allowedOrigins = process.env.LLM_ALLOWED_PROVIDER_ORIGINS?.split(',').map((origin) => origin.trim());
  if (customOrigin && !allowedOrigins?.includes(url.origin)) {
    return fail(403, 'The provider origin is not approved by the server.', { 'X-Provider-Origin-Not-Allowed': '1' });
  }

  return forward(request, url, buildRequest(settings, url, messages));
}

async function forward(
  request: Request,
  url: string | URL,
  upstreamRequest: { headers: Record<string, string>; body: unknown },
) {
  try {
    const upstream = await fetch(url, {
      method: 'POST',
      headers: upstreamRequest.headers,
      body: JSON.stringify(upstreamRequest.body),
      redirect: 'error',
      signal: AbortSignal.any([request.signal, AbortSignal.timeout(providerTimeoutMs)]),
      cache: 'no-store',
    });
    return await modelResponse(upstream);
  } catch (error) {
    if (error instanceof DOMException && error.name === 'TimeoutError') {
      return fail(504, 'The model provider did not respond in time.');
    }
    return fail(502, 'The model provider request failed.');
  }
}
