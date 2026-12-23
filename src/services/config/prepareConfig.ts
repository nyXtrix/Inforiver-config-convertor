import { createScanner, parse, type ParseError } from 'jsonc-parser';
import strings from '../../constant/en-us.json';

// jsonc-parser declares SyntaxKind as a const enum, which is not available with isolatedModules.
const endOfFileToken = 17;

export class ConfigInputError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ConfigInputError';
  }
}

function positionAt(source: string, offset: number) {
  const lines = source.slice(0, offset).split(/\r\n|\r|\n/);
  return { line: lines.length, column: lines[lines.length - 1].length + 1 };
}

function minifyJson(source: string) {
  const scanner = createScanner(source, true);
  const tokens: string[] = [];
  while (scanner.scan() !== endOfFileToken) {
    const start = scanner.getTokenOffset();
    tokens.push(source.slice(start, start + scanner.getTokenLength()));
  }
  return tokens.join('');
}

export interface PreparedConfig {
  json: string;
  /** Report page display name and 1-based page order, present for PBIX configs. */
  page?: string;
  pageNumber?: number;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function pbixPage(value: Record<string, unknown>): Pick<PreparedConfig, 'page' | 'pageNumber'> {
  const { meta } = value;
  if (!isRecord(meta) || meta.source !== 'pbix') return {};
  return {
    page: typeof meta.page === 'string' && meta.page.trim() ? meta.page.trim() : undefined,
    pageNumber: typeof meta.pageNumber === 'number' && Number.isInteger(meta.pageNumber) && meta.pageNumber > 0
      ? meta.pageNumber
      : undefined,
  };
}

/** Returns one minified JSON config per visual: a single object, or each object of an array. */
export function prepareConfigs(source: string): PreparedConfig[] {
  if (!source.trim()) throw new ConfigInputError(strings.configEmpty);

  const errors: ParseError[] = [];
  const value: unknown = parse(source, errors, {
    disallowComments: true,
    allowTrailingComma: false,
  });

  if (errors.length) {
    const { line, column } = positionAt(source, errors[0].offset);
    throw new ConfigInputError(
      strings.configInvalidJson
        .replace('{line}', String(line))
        .replace('{column}', String(column)),
    );
  }

  if (Array.isArray(value)) {
    if (!value.length || !value.every(isRecord)) throw new ConfigInputError(strings.configNotObject);
    return value.map((item) => ({ json: JSON.stringify(item), ...pbixPage(item) }));
  }

  if (!isRecord(value)) throw new ConfigInputError(strings.configNotObject);

  return [{ json: minifyJson(source), ...pbixPage(value) }];
}
