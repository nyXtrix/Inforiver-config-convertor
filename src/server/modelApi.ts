import 'server-only';
import type { llmChatMessage } from '../types/llm.types';

const maxRequestBytes = 4 * 1024 * 1024;
const loopbackHost = /^(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/i;

export function fail(status: number, message: string, headers?: HeadersInit) {
  return Response.json({ error: message }, { status, headers });
}

function isMessage(value: unknown): value is llmChatMessage {
  return typeof value === 'object' && value !== null
    && 'role' in value && (value.role === 'system' || value.role === 'user')
    && 'content' in value && typeof value.content === 'string';
}

// Vercel exposes its deployment domains at runtime; APP_ALLOWED_HOSTS adds custom domains.
function getAllowedHosts() {
  const { VERCEL_URL, VERCEL_BRANCH_URL, VERCEL_PROJECT_PRODUCTION_URL, APP_ALLOWED_HOSTS } = process.env;
  return new Set([VERCEL_URL, VERCEL_BRANCH_URL, VERCEL_PROJECT_PRODUCTION_URL, ...(APP_ALLOWED_HOSTS?.split(',') ?? [])]
    .map((host) => host?.trim().toLowerCase())
    .filter(Boolean));
}

function originHost(origin: string) {
  try {
    return new URL(origin).host;
  } catch {
    return undefined;
  }
}

export function validateModelRequest(request: Request) {
  const host = request.headers.get('host')?.toLowerCase() ?? '';
  const origin = request.headers.get('origin');
  if (!(loopbackHost.test(host) || getAllowedHosts().has(host)) || (origin && originHost(origin) !== host)
    || request.headers.get('sec-fetch-site') === 'cross-site') {
    return fail(403, 'Only same-origin requests from an allowed host are accepted.');
  }
  if (request.headers.get('content-type')?.split(';')[0].trim() !== 'application/json') {
    return fail(415, 'Use application/json for model requests.');
  }
}

export async function readModelRequest(request: Request) {
  if (!request.body) return fail(400, 'Invalid JSON.');
  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let size = 0;
  let text = '';
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxRequestBytes) {
        await reader.cancel();
        return fail(413, 'Model request is too large.');
      }
      text += decoder.decode(value, { stream: true });
    }
    text += decoder.decode();
  } catch {
    return fail(400, 'Could not read the request body.');
  } finally {
    reader.releaseLock();
  }

  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return fail(400, 'Invalid JSON.');
  }
  const messages = body && typeof body === 'object' && 'messages' in body ? body.messages : undefined;
  if (!Array.isArray(messages) || !messages.length || !messages.every(isMessage)) {
    return fail(400, 'Provide system or user messages with text content.');
  }

  return {
    messages: messages.map(({ role, content }) => ({ role, content })),
    settings: body && typeof body === 'object' && 'settings' in body ? body.settings : undefined,
  };
}

export async function modelResponse(upstream: Response) {
  if (!upstream.ok) {
    await upstream.body?.cancel();
    return fail(upstream.status, 'The model provider rejected the request.');
  }
  return new Response(upstream.body, {
    status: upstream.status,
    headers: { 'Content-Type': 'application/json' },
  });
}
