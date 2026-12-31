import strings from '../constant/en-us.json';
import { isInforiverType } from './cleanConfig';
import { formatJson, isObject, readText, readVisualList, visualsToJson, type JsonObject } from './json';

const endOfCentralDirectorySignature = 0x06054b50;
const centralDirectorySignature = 0x02014b50;
const localFileHeaderSignature = 0x04034b50;
const endOfCentralDirectoryMinSize = 22;
const maxCommentSize = 0xffff;

class ZipFormatError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ZipFormatError';
  }
}

interface ZipEntry {
  name: string;
  method: number;
  compressedSize: number;
  localHeaderOffset: number;
}

async function readRange(file: Blob, start: number, end: number) {
  return new DataView(await file.slice(start, end).arrayBuffer());
}

async function listZipEntries(file: Blob): Promise<ZipEntry[]> {
  const tailStart = Math.max(0, file.size - endOfCentralDirectoryMinSize - maxCommentSize);
  const tail = await readRange(file, tailStart, file.size);

  let directoryEnd = -1;
  for (let i = tail.byteLength - endOfCentralDirectoryMinSize; i >= 0; i--) {
    if (tail.getUint32(i, true) === endOfCentralDirectorySignature) {
      directoryEnd = i;
      break;
    }
  }
  if (directoryEnd < 0) throw new ZipFormatError('End of central directory not found.');

  const entryCount = tail.getUint16(directoryEnd + 10, true);
  const directorySize = tail.getUint32(directoryEnd + 12, true);
  const directoryOffset = tail.getUint32(directoryEnd + 16, true);
  if (entryCount === 0xffff || directoryOffset === 0xffffffff) throw new ZipFormatError('ZIP64 archives are not supported.');

  const directory = await readRange(file, directoryOffset, directoryOffset + directorySize);
  const decoder = new TextDecoder();
  const entries: ZipEntry[] = [];
  let offset = 0;

  for (let i = 0; i < entryCount; i++) {
    if (directory.getUint32(offset, true) !== centralDirectorySignature) throw new ZipFormatError('Invalid central directory entry.');
    const nameLength = directory.getUint16(offset + 28, true);
    const extraLength = directory.getUint16(offset + 30, true);
    const commentLength = directory.getUint16(offset + 32, true);
    const nameBytes = new Uint8Array(directory.buffer, directory.byteOffset + offset + 46, nameLength);
    entries.push({
      name: decoder.decode(nameBytes),
      method: directory.getUint16(offset + 10, true),
      compressedSize: directory.getUint32(offset + 20, true),
      localHeaderOffset: directory.getUint32(offset + 42, true),
    });
    offset += 46 + nameLength + extraLength + commentLength;
  }

  return entries;
}

async function readZipEntry(file: Blob, entry: ZipEntry): Promise<Uint8Array> {
  const header = await readRange(file, entry.localHeaderOffset, entry.localHeaderOffset + 30);
  if (header.getUint32(0, true) !== localFileHeaderSignature) throw new ZipFormatError(`Invalid local header for ${entry.name}.`);
  const dataStart = entry.localHeaderOffset + 30 + header.getUint16(26, true) + header.getUint16(28, true);
  const data = file.slice(dataStart, dataStart + entry.compressedSize);

  if (entry.method === 0) return new Uint8Array(await data.arrayBuffer());
  if (entry.method !== 8) throw new ZipFormatError(`Unsupported compression method ${entry.method} for ${entry.name}.`);

  const stream = data.stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

interface PbixField {
  unifiedName: string;
  label: string;
  kind: string;
  formula?: string;
}

interface PbixVisual extends JsonObject {
  config: JsonObject;
  meta: JsonObject;
}

class PbixInputError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PbixInputError';
  }
}

const roleKeys: Record<string, string> = {
  category: 'axis',
  group: 'groups',
  ameasure: 'values',
  tmeasure: 'tooltipMeasures',
  textmeasure: 'tooltipText',
  othermeasure: 'otherFields',
};

// Order matches Power BI aggregate numbers
const aggregations = ['Sum', 'Avg', 'DistinctCount', 'Min', 'Max', 'Count', 'Median', 'StandardDeviation', 'Variance'];

const comparisonSigns = ['=', '>', '>=', '<', '<='];
const mathSigns = ['+', '-', '*', '/'];
const timeUnits = ['days', 'weeks', 'months', 'years', 'decades', 'seconds', 'minutes', 'hours'];

const visualPathPattern = /^Report\/definition\/pages\/([^/]+)\/visuals\/([^/]+)\/visual\.json$/;
const pagePathPattern = /^Report\/definition\/pages\/([^/]+)\/page\.json$/;

async function readJson(file: Blob, entry: ZipEntry): Promise<unknown> {
  return JSON.parse(new TextDecoder().decode(await readZipEntry(file, entry)));
}

// Example: 'text', 12D, true
function decodeLiteral(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  if (/^-?\d+(\.\d+)?(E[+-]?\d+)?[DLM]$/i.test(value)) return Number(value.slice(0, -1));
  const date = /^datetime'(.+)'$/.exec(value)?.[1];
  if (date) return date.replace(/T00:00:00(?:\.0+)?$/, '');
  const text = value.startsWith("'") && value.endsWith("'") ? value.slice(1, -1).replace(/''/g, "'") : value;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

function getFieldName(expr: JsonObject): string | undefined {
  const getTableName = (value: unknown) => {
    const source = isObject(value) && isObject(value.SourceRef) ? value.SourceRef : {};
    return String(source.Entity ?? source.Source ?? '');
  };
  for (const kind of ['Column', 'Measure']) {
    const field = expr[kind];
    if (isObject(field)) return [getTableName(field.Expression), String(field.Property)].filter(Boolean).join('.');
  }
  if (isObject(expr.Aggregation)) {
    const inner = writeValue(expr.Aggregation.Expression);
    const name = aggregations[Number(expr.Aggregation.Function)] ?? `Aggregation${String(expr.Aggregation.Function)}`;
    return `${name}(${inner})`;
  }
  if (isObject(expr.HierarchyLevel)) {
    const hierarchy = isObject(expr.HierarchyLevel.Expression) && isObject(expr.HierarchyLevel.Expression.Hierarchy)
      ? expr.HierarchyLevel.Expression.Hierarchy
      : {};
    return `${getTableName(hierarchy.Expression)}.${String(hierarchy.Hierarchy)}.${String(expr.HierarchyLevel.Level)}`;
  }
  return undefined;
}

function writeValue(value: unknown): string {
  const simpleValue = simplify(value);
  return typeof simpleValue === 'object' ? JSON.stringify(simpleValue) : String(simpleValue);
}

function writeList(values: unknown, separator: string) {
  return Array.isArray(values) ? values.map(writeValue).join(separator) : '';
}

function writeColorScale({ Input, FillRule }: JsonObject) {
  const scale = isObject(FillRule) ? Object.values(FillRule).find(isObject) : undefined;
  const stops = ['min', 'mid', 'max'].flatMap((name) => {
    const stop = scale?.[name];
    if (!isObject(stop)) return [];
    const position = stop.value === undefined ? '' : ` at ${writeValue(stop.value)}`;
    return [`${name} ${writeValue(stop.color)}${position}`];
  });
  return `color scale by ${writeValue(Input)}: ${stops.join(', ')}`;
}

// Example: Sum(Sales.Amount) >= 100
function writeExpression(expression: JsonObject): string | undefined {
  const [type, ...otherKeys] = Object.keys(expression).filter((key) => key !== 'Annotations');
  const details = expression[type];
  if (otherKeys.length || !isObject(details)) return undefined;
  const { Expression, Left, Right } = details;

  switch (type) {
    case 'SelectRef': return String(details.ExpressionName);
    case 'ResourcePackageItem': return String(details.ItemName);
    case 'ScopedEval':
    case 'DateSpan': return writeValue(Expression);
    case 'Min':
    case 'Max': return `${type}(${writeValue(Expression)})`;
    case 'Not': return `not (${writeValue(Expression)})`;
    case 'And': return `${writeValue(Left)} and ${writeValue(Right)}`;
    case 'Or': return `(${writeValue(Left)} or ${writeValue(Right)})`;
    case 'Contains': return `${writeValue(Left)} contains ${writeValue(Right)}`;
    case 'StartsWith': return `${writeValue(Left)} starts with ${writeValue(Right)}`;
    case 'Comparison': return `${writeValue(Left)} ${comparisonSigns[Number(details.ComparisonKind)]} ${writeValue(Right)}`;
    case 'Arithmetic': return `(${writeValue(Left)} ${mathSigns[Number(details.Operator)]} ${writeValue(Right)})`;
    case 'Between': return `${writeValue(Expression)} from ${writeValue(details.LowerBound)} to ${writeValue(details.UpperBound)}`;
    case 'DateAdd': {
      const amount = Number(details.Amount);
      return `${writeValue(Expression)} ${amount < 0 ? '-' : '+'} ${Math.abs(amount)} ${timeUnits[Number(details.TimeUnit)]}`;
    }
    case 'RangePercent': return `${Math.round(Number(details.Percent) * 1000) / 10}% of the range ${writeValue(details.Min)} to ${writeValue(details.Max)}`;
    case 'FillRule': return writeColorScale(details);
    case 'In': {
      const values = Array.isArray(details.Values)
        ? details.Values.map((row) => writeList(row, ' / ')).join(', ')
        : writeValue(details.Table);
      return `${writeList(details.Expressions, ' / ')} is ${values}`;
    }
    default: return undefined;
  }
}

function getSourceName(source: JsonObject): string {
  const query = isObject(source.Expression) && isObject(source.Expression.Subquery) ? source.Expression.Subquery.Query : undefined;
  if (!isObject(query)) return String(source.Entity ?? source.Name);
  const [order] = Array.isArray(query.OrderBy) ? useTableNames(query, query.OrderBy) : [];
  if (!isObject(order)) return `the first ${String(query.Top)}`;
  return `the ${order.Direction === 1 ? 'bottom' : 'top'} ${String(query.Top)} by ${writeValue(order.Expression)}`;
}

// Filters use short table names such as `s`
function useTableNames(query: JsonObject, parts: unknown[]): unknown[] {
  const sources = Array.isArray(query.From) ? query.From.filter(isObject) : [];
  const names = new Map(sources.map((source) => [source.Name, getSourceName(source)]));
  const namedParts: unknown = JSON.parse(JSON.stringify(parts), (key, value: unknown) => (
    key === 'SourceRef' && isObject(value) && value.Source !== undefined
      ? { Entity: names.get(value.Source) ?? value.Source }
      : value
  ));
  return Array.isArray(namedParts) ? namedParts : [];
}

// Visuals such as Deneb save their code as JSON text
const codeKeys = new Set(['jsonSpec', 'jsonConfig']);

function readCode(value: unknown): string | undefined {
  const text = isObject(value) ? readText(value, 'expr', 'Literal', 'Value') : '';
  return text.startsWith("'") ? text.slice(1, -1).replace(/''/g, "'") : undefined;
}

function simplifyObject(object: JsonObject): JsonObject {
  return Object.fromEntries(Object.entries(object).map(([key, value]) => [
    key,
    (codeKeys.has(key) ? readCode(value) : undefined) ?? simplify(value),
  ]));
}

function simplify(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(simplify);
  if (!isObject(value)) return value;
  if (isObject(value.expr)) return simplify(value.expr);
  if (isObject(value.solid) && isObject(value.solid.color)) return simplify(value.solid.color);
  if (isObject(value.Literal)) return decodeLiteral(value.Literal.Value);
  if (isObject(value.ThemeDataColor)) {
    const percent = Number(value.ThemeDataColor.Percent) || 0;
    return `theme color ${String(value.ThemeDataColor.ColorId)}${percent ? ` (${Math.round(percent * 100)}%)` : ''}`;
  }
  if (isObject(value.SourceRef)) return String(value.SourceRef.Entity ?? value.SourceRef.Source);
  if (isObject(value.Conditional) && Array.isArray(value.Conditional.Cases)) {
    return value.Conditional.Cases.filter(isObject)
      .map(({ Condition, Value }) => `${writeValue(Value)} if ${writeValue(Condition)}`);
  }
  if (Array.isArray(value.From) && Array.isArray(value.Where)) {
    return useTableNames(value, value.Where).filter(isObject).map(({ Condition }) => writeValue(Condition)).join(' and ');
  }
  return getFieldName(value) ?? writeExpression(value) ?? simplifyObject(value);
}

function simplifySelector(selector: unknown): unknown {
  if (!isObject(selector)) return selector;
  if (typeof selector.metadata === 'string') return selector.metadata;
  if (typeof selector.id === 'string') return selector.id;
  if (Array.isArray(selector.data)) {
    const points = selector.data.filter(isObject).map(({ scopeId }) => (scopeId ? writeValue(scopeId) : 'each value'));
    return points.join(' and ');
  }
  return simplify(selector);
}

function readSection(entry: JsonObject): JsonObject {
  const selector = entry.selector ? { selector: simplifySelector(entry.selector) } : {};
  const properties = isObject(entry.properties) ? entry.properties : {};
  const settings = simplify(properties);
  return { ...selector, ...(isObject(settings) ? settings : { value: settings }) };
}

// Inforiver saves its config inside one section
function readFormatting(sections: unknown, isInforiver = false): JsonObject {
  const config: JsonObject = {};
  if (!isObject(sections)) return config;

  for (const [sectionName, entries] of Object.entries(sections)) {
    if (!Array.isArray(entries)) continue;
    const settings = entries.filter(isObject).map(readSection)
      .filter((section) => isInforiver || Object.keys(section).some((key) => key !== 'selector'));
    if (!settings.length) continue;
    const onlySettings = settings.length === 1 && !('selector' in settings[0]) ? settings[0] : undefined;
    const isSavedConfig = isInforiver && onlySettings !== undefined
      && Object.values(onlySettings).some((value) => typeof value === 'object' && value !== null);

    if (isSavedConfig) Object.assign(config, onlySettings);
    else if (!(sectionName in config)) config[sectionName] = onlySettings ?? settings;
  }
  return config;
}

function getProjections(role: unknown): unknown[] {
  return isObject(role) && Array.isArray(role.projections) ? role.projections : [];
}

function readField(projection: JsonObject): PbixField {
  const field = isObject(projection.field) ? projection.field : {};
  const [kind = ''] = Object.keys(field);
  return {
    unifiedName: String(projection.queryRef ?? ''),
    label: String(projection.displayName ?? projection.nativeQueryRef ?? projection.queryRef ?? ''),
    kind,
    formula: kind === 'NativeVisualCalculation' ? readText(field, kind, 'Expression') : undefined,
  };
}

function readFields(fieldRoles: JsonObject): JsonObject {
  return Object.fromEntries(Object.entries(fieldRoles).map(([roleName, role]) => [
    roleKeys[roleName] ?? roleName,
    getProjections(role).filter(isObject).map(readField),
  ]));
}

async function readPageNames(file: Blob, entries: ZipEntry[]): Promise<Map<string, string>> {
  const pageNames = new Map<string, string>();
  for (const entry of entries) {
    const pageId = pagePathPattern.exec(entry.name)?.[1];
    if (!pageId) continue;
    const page = await readJson(file, entry);
    pageNames.set(pageId, readText(page, 'displayName') || pageId);
  }
  return pageNames;
}

async function readPageOrder(file: Blob, entries: ZipEntry[]): Promise<string[]> {
  const pagesEntry = entries.find((entry) => entry.name === 'Report/definition/pages/pages.json');
  const pages = pagesEntry ? await readJson(file, pagesEntry) : undefined;
  return isObject(pages) && Array.isArray(pages.pageOrder) ? pages.pageOrder.map(String) : [];
}

// Formatting refers to fields with IDs such as `select1`
function useFieldLabels(formatting: unknown, fieldRoles: JsonObject): unknown {
  if (!isObject(formatting)) return formatting;
  const fields = Object.values(fieldRoles).flatMap(getProjections).filter(isObject).map(readField);
  const labels = new Map(fields.map(({ unifiedName, label }) => [unifiedName, label]));
  return JSON.parse(JSON.stringify(formatting), (key, value: unknown) => (
    (key === 'ExpressionName' || key === 'metadata') && typeof value === 'string' ? labels.get(value) ?? value : value
  ));
}

function readConfig(container: JsonObject, visual: JsonObject, fieldRoles: JsonObject): JsonObject {
  const isInforiver = isInforiverType(readText(visual, 'visualType'));
  const objects = isInforiver ? visual.objects : useFieldLabels(visual.objects, fieldRoles);
  const config = readFormatting(objects, isInforiver);
  if (isObject(visual.visualContainerObjects)) config.visualContainer = readFormatting(visual.visualContainerObjects);
  if (isObject(visual.query) && visual.query.sortDefinition) config.sortDefinition = simplify(visual.query.sortDefinition);
  const filters = isObject(container.filterConfig) ? container.filterConfig.filters : undefined;
  if (Array.isArray(filters)) {
    const usedFilters = filters.filter(isObject).filter(({ filter }) => isInforiver || filter);
    config.filters = usedFilters.map((filter) => simplify(isInforiver ? filter : filter.filter));
  }
  return config;
}

async function extractPbixVisuals(file: Blob): Promise<PbixVisual[]> {
  let entries: ZipEntry[];
  try {
    entries = await listZipEntries(file);
  } catch {
    throw new PbixInputError(strings.pbixInvalid);
  }

  const hasReportFiles = entries.some(({ name }) => visualPathPattern.test(name) || pagePathPattern.test(name));
  if (!hasReportFiles) {
    const isLegacyFormat = entries.some(({ name }) => name === 'Report/Layout');
    throw new PbixInputError(isLegacyFormat ? strings.pbixLegacyFormat : strings.pbixInvalid);
  }

  const pageNames = await readPageNames(file, entries);
  const pageOrder = await readPageOrder(file, entries);
  const pageIds = [...new Set([...pageOrder, ...pageNames.keys()])];

  const foundVisuals: { pageIndex: number; x: number; y: number; visual: PbixVisual }[] = [];
  for (const entry of entries) {
    const pageId = visualPathPattern.exec(entry.name)?.[1];
    if (!pageId) continue;

    const container = await readJson(file, entry);
    if (!isObject(container) || !isObject(container.visual)) continue;
    const { visual, position } = container;
    const fieldRoles = isObject(visual.query) && isObject(visual.query.queryState) ? visual.query.queryState : {};

    const pageIndex = pageIds.indexOf(pageId);
    foundVisuals.push({
      pageIndex: pageIndex < 0 ? Number.MAX_SAFE_INTEGER : pageIndex,
      x: isObject(position) ? Number(position.x) || 0 : 0,
      y: isObject(position) ? Number(position.y) || 0 : 0,
      visual: {
        config: readConfig(container, visual, fieldRoles),
        meta: {
          source: 'pbix',
          visualType: String(visual.visualType ?? ''),
          page: pageNames.get(pageId) ?? pageId,
          pageNumber: pageIndex < 0 ? undefined : pageIndex + 1,
          ...readFields(fieldRoles),
        },
      },
    });
  }
  if (!foundVisuals.length) throw new PbixInputError(strings.pbixNoVisuals);

  foundVisuals.sort((first, second) => first.pageIndex - second.pageIndex || first.y - second.y || first.x - second.x);
  return foundVisuals.map(({ visual }) => visual);
}

type VisualFileContent = { visuals: JsonObject[] } | { text: string };

export function isPbixFile(file: File) {
  return file.name.toLowerCase().endsWith('.pbix');
}

export function isSupportedFile(file: File) {
  return isPbixFile(file) || file.name.toLowerCase().endsWith('.json');
}

export async function readVisualFile(file: File): Promise<VisualFileContent> {
  if (isPbixFile(file)) {
    const visuals = await extractPbixVisuals(file);
    return visuals.length > 1 ? { visuals } : { text: visualsToJson(visuals) };
  }

  const text = await file.text();
  const visuals = readVisualList(text);
  return visuals ? { visuals } : { text: formatJson(text) ?? text };
}

export function getFileErrorMessage(file: File, error: unknown) {
  if (error instanceof PbixInputError) return error.message;
  if (!isPbixFile(file)) return strings.fileReadError;
  console.error(strings.pbixInvalid, error);
  return strings.pbixInvalid;
}
