import { applyEdits, format, parse, type ParseError } from 'jsonc-parser';

export type JsonObject = Record<string, unknown>;

export function isObject(value: unknown): value is JsonObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function readText(value: unknown, ...path: string[]): string {
  let current = value;
  for (const key of path) current = isObject(current) ? current[key] : undefined;
  return typeof current === 'string' ? current : '';
}

export function mapValues(object: JsonObject, change: (value: unknown, key: string) => unknown): JsonObject {
  const result: JsonObject = {};
  for (const [key, value] of Object.entries(object)) {
    const newValue = change(value, key);
    if (newValue !== undefined) result[key] = newValue;
  }
  return result;
}

export function undefinedIfEmpty(object: JsonObject): JsonObject | undefined {
  return Object.keys(object).length ? object : undefined;
}

export function formatJson(text: string): string | undefined {
  const errors: ParseError[] = [];
  parse(text, errors, { disallowComments: true, allowTrailingComma: false });
  if (errors.length) return undefined;
  return applyEdits(text, format(text, undefined, { insertSpaces: true, tabSize: 2 }));
}

export function readVisualList(jsonText: string): JsonObject[] | undefined {
  try {
    const value: unknown = JSON.parse(jsonText);
    const visuals: unknown[] = Array.isArray(value) ? value : [];
    return visuals.length > 1 && visuals.every(isObject) ? visuals : undefined;
  } catch {
    return undefined;
  }
}

export function visualsToJson(visuals: JsonObject[]): string {
  return JSON.stringify(visuals.length === 1 ? visuals[0] : visuals, null, 2);
}
