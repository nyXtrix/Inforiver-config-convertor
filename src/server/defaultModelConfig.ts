import 'server-only';

export function getDefaultModelConfig() {
  const apiKey = process.env.DEFAULT_MODEL_KEY?.trim();
  const modelId = process.env.DEFAULT_MODEL_ID?.trim();

  if (!apiKey || !modelId) {
    return { missingVariable: !apiKey ? 'DEFAULT_MODEL_KEY' : 'DEFAULT_MODEL_ID' };
  }

  return { apiKey, modelId, endpoint: 'https://openrouter.ai/api/v1/chat/completions' };
}
