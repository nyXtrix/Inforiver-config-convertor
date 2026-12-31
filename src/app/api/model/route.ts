import {
  buildPrompt, buildProviderRequest, getDefaultModelConfig, getProviderUrl, sendToProvider,
} from '../../../server/modelProvider';
import { checkRequestSource, errorResponse, readModelRequest } from '../../../server/modelApi';
import type { ChatMessage } from '../../../types/provider.types';
import { isObject } from '../../../utils/json';
import { getMissingFields, isProviderSettings } from '../../../utils/providerSettings';

// Must be longer than the provider timeout
export const maxDuration = 510;

const defaultModelErrorHeaders = { 'X-Default-Model-Unconfigured': '1' };

async function askDefaultModel(messages: ChatMessage[], browserSignal: AbortSignal) {
  const config = getDefaultModelConfig();
  if (config.missingVariable !== undefined) {
    return errorResponse(503, `${config.missingVariable} is not configured.`, defaultModelErrorHeaders);
  }

  const response = await sendToProvider({
    url: config.endpoint,
    headers: { Authorization: `Bearer ${config.apiKey}` },
    body: { model: config.modelId, messages },
  }, browserSignal);
  const isKeyRejected = response.status === 401 || response.status === 403;
  return isKeyRejected
    ? errorResponse(503, 'The default model key was rejected.', defaultModelErrorHeaders)
    : response;
}

export async function POST(request: Request) {
  const sourceError = checkRequestSource(request);
  if (sourceError) return sourceError;

  const modelRequest = await readModelRequest(request);
  if (modelRequest instanceof Response) return modelRequest;
  const { settings, task } = modelRequest;
  const messages = buildPrompt(task);

  if (isObject(settings) && settings.provider === 'default') return askDefaultModel(messages, request.signal);

  if (!isProviderSettings(settings) || getMissingFields(settings).length) {
    return errorResponse(400, 'Provide valid provider settings.');
  }
  const providerUrl = getProviderUrl(settings);
  if (!providerUrl) return errorResponse(400, 'Provide a valid provider URL.');

  return sendToProvider(buildProviderRequest(settings, providerUrl, messages), request.signal);
}
