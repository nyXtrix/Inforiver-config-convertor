import 'server-only';
import type { ModelTask } from '../types/provider.types';
import { isObject } from '../utils/json';

const maxRequestBytes = 4 * 1024 * 1024;
const localHostPattern = /^(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/i;

export function errorResponse(status: number, message: string, headers?: HeadersInit) {
  return Response.json({ error: message }, { status, headers });
}

function getAllowedHosts() {
  const { VERCEL_URL, VERCEL_BRANCH_URL, VERCEL_PROJECT_PRODUCTION_URL, APP_ALLOWED_HOSTS } = process.env;
  const customHosts = APP_ALLOWED_HOSTS?.split(',') ?? [];
  return new Set([VERCEL_URL, VERCEL_BRANCH_URL, VERCEL_PROJECT_PRODUCTION_URL, ...customHosts]
    .map((host) => host?.trim().toLowerCase())
    .filter(Boolean));
}

function getHost(url: string) {
  try {
    return new URL(url).host;
  } catch {
    return undefined;
  }
}

export function checkRequestSource(request: Request): Response | undefined {
  const host = request.headers.get('host')?.toLowerCase() ?? '';
  const origin = request.headers.get('origin');
  const isAllowedHost = localHostPattern.test(host) || getAllowedHosts().has(host);
  const isOtherOrigin = origin !== null && origin !== '' && getHost(origin) !== host;
  const isOtherSite = request.headers.get('sec-fetch-site') === 'cross-site';

  if (!isAllowedHost || isOtherOrigin || isOtherSite) {
    return errorResponse(403, 'Only same-origin requests from an allowed host are accepted.');
  }
  if (request.headers.get('content-type')?.split(';')[0].trim() !== 'application/json') {
    return errorResponse(415, 'Use application/json for model requests.');
  }
  return undefined;
}

async function readBody(body: ReadableStream<Uint8Array>): Promise<string | Response> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let size = 0;
  let text = '';
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) return text + decoder.decode();
      size += value.byteLength;
      if (size > maxRequestBytes) {
        await reader.cancel();
        return errorResponse(413, 'Model request is too large.');
      }
      text += decoder.decode(value, { stream: true });
    }
  } catch {
    return errorResponse(400, 'Could not read the request body.');
  } finally {
    reader.releaseLock();
  }
}

function readTask(task: unknown): ModelTask | undefined {
  if (!isObject(task)) return undefined;
  if (task.type === 'testConnection') return { type: 'testConnection' };
  if (task.type === 'writeBrief' && typeof task.visualOutline === 'string' && task.visualOutline.trim()) {
    return { type: 'writeBrief', visualOutline: task.visualOutline };
  }
  return undefined;
}

export async function readModelRequest(request: Request): Promise<{ task: ModelTask; settings: unknown } | Response> {
  if (!request.body) return errorResponse(400, 'Invalid JSON.');
  const text = await readBody(request.body);
  if (text instanceof Response) return text;

  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return errorResponse(400, 'Invalid JSON.');
  }

  const task = isObject(body) ? readTask(body.task) : undefined;
  if (!isObject(body) || !task) return errorResponse(400, 'Provide a visual outline or a connection test.');
  return { task, settings: body.settings };
}
