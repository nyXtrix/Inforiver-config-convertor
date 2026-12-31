import { parse, type ParseError } from 'jsonc-parser';
import strings from '../constant/en-us.json';
import type { PreparedVisual, VisualBrief, VisualSummary } from '../types/visual.types';
import { cleanVisualConfig, isInforiverType } from './cleanConfig';
import { isObject, readText, type JsonObject } from './json';

function isSingleValue(value: unknown) {
  return !isObject(value) && !Array.isArray(value);
}

function formatValue(value: unknown) {
  return typeof value === 'string' ? JSON.stringify(value) : String(value);
}

function listToLines(list: unknown[], indent: string): string[] {
  return list.flatMap((item) => {
    if (isSingleValue(item)) return [`${indent}- ${formatValue(item)}`];
    const [firstLine = '', ...otherLines] = toLines(item, `${indent}  `);
    return [`${indent}- ${firstLine.trimStart()}`, ...otherLines];
  });
}

function objectToLines(object: JsonObject, indent: string): string[] {
  return Object.entries(object).flatMap(([key, value]) => {
    if (isSingleValue(value)) return [`${indent}${key}: ${formatValue(value)}`];
    if (Array.isArray(value) && value.every(isSingleValue)) {
      return [`${indent}${key}: [${value.map(formatValue).join(', ')}]`];
    }
    return [`${indent}${key}:`, ...toLines(value, `${indent}  `)];
  });
}

function toLines(value: unknown, indent: string): string[] {
  if (Array.isArray(value)) return listToLines(value, indent);
  if (isObject(value)) return objectToLines(value, indent);
  return [`${indent}${formatValue(value)}`];
}

function toOutline(settings: JsonObject): string {
  return toLines(settings, '').join('\n');
}

export class ConfigInputError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ConfigInputError';
  }
}

function parseJson(text: string): unknown {
  const errors: ParseError[] = [];
  const value: unknown = parse(text, errors, { disallowComments: true, allowTrailingComma: false });
  if (!errors.length) return value;

  const linesBeforeError = text.slice(0, errors[0].offset).split(/\r\n|\r|\n/);
  const line = linesBeforeError.length;
  const column = linesBeforeError[line - 1].length + 1;
  throw new ConfigInputError(strings.configInvalidJson
    .replace('{line}', String(line))
    .replace('{column}', String(column)));
}

function getPage(visual: JsonObject): Pick<PreparedVisual, 'page' | 'pageNumber'> {
  const { meta } = visual;
  if (!isObject(meta) || meta.source !== 'pbix') return {};

  const { pageNumber } = meta;
  const isValidNumber = typeof pageNumber === 'number' && Number.isInteger(pageNumber) && pageNumber > 0;
  return {
    page: readText(meta, 'page').trim() || undefined,
    pageNumber: isValidNumber ? pageNumber : undefined,
  };
}

export function prepareConfig(jsonText: string): PreparedVisual[] {
  if (!jsonText.trim()) throw new ConfigInputError(strings.configEmpty);

  const value = parseJson(jsonText);
  const visuals: unknown[] = Array.isArray(value) ? value : [value];
  if (!visuals.length || !visuals.every(isObject)) throw new ConfigInputError(strings.configNotObject);

  return visuals.map((visual) => {
    const { isInforiver, typeName } = describeVisual(visual);
    const visualName = isInforiver ? {} : { visualName: typeName };
    return { outline: toOutline({ ...visualName, ...cleanVisualConfig(visual, isInforiver) }), ...getPage(visual) };
  });
}

const matrixTemplates = new Set(['matrix', 'table']);
const matrixSettings = ['templateConfig', 'layout', 'totalUtility', 'manageMeasures', 'calculatedColumns'];

// Names people see in Power BI, when they differ from the saved name
const powerBiNames: Record<string, string> = {
  actionButton: 'Button',
  advancedSlicerVisual: 'Button slicer',
  aiNarratives: 'Smart narrative',
  barChart: 'Stacked bar chart',
  basicShape: 'Shape',
  columnChart: 'Stacked column chart',
  hundredPercentStackedAreaChart: '100% stacked area chart',
  hundredPercentStackedBarChart: '100% stacked bar chart',
  hundredPercentStackedColumnChart: '100% stacked column chart',
  keyDriversVisual: 'Key influencers',
  lineClusteredColumnComboChart: 'Line and clustered column chart',
  lineStackedColumnComboChart: 'Line and stacked column chart',
  multiRowCard: 'Multi-row card',
  pivotTable: 'Matrix',
  pythonVisual: 'Python visual',
  qnaVisual: 'Q&A',
  rdlVisual: 'Paginated report',
  scriptVisual: 'R visual',
  textbox: 'Text box',
};

function toSentenceCase(name: string) {
  const text = name.toLowerCase();
  return (text.charAt(0).toUpperCase() + text.slice(1)).replace(/\bkpi\b/i, 'KPI');
}

// COLUMN_VERTICAL becomes Column chart
function getChartName(templateId: string) {
  const words = templateId.toLowerCase().split('_').filter(Boolean);
  const skippedWords = ['vertical', 'horizontal', 'chart'];
  const chartWords = words.filter((word) => !skippedWords.includes(word));
  if (words.includes('horizontal')) chartWords.unshift('horizontal');
  return toSentenceCase([...chartWords, 'chart'].join(' '));
}

function getVisualTypeName(visualType: string) {
  if (powerBiNames[visualType]) return powerBiNames[visualType];
  const typeWithoutId = visualType.replace(/_?(?:[0-9A-F]{8}_[0-9A-F]{4}_|[0-9A-F]{16}|\d{10}).*$/, '');
  const name = typeWithoutId
    .replace(/^PBI_CV$|(?:Ex|Visual)$/, '')
    .replace(/([a-z])([A-Z])|([A-Z])([A-Z][a-z])/g, '$1$3 $2$4')
    .replace(/_/g, ' ')
    .trim();
  if (!name) return 'Custom visual';
  const isCustomVisual = typeWithoutId !== visualType;
  return isCustomVisual ? name.charAt(0).toUpperCase() + name.slice(1) : toSentenceCase(name);
}

function getTextBoxText(config: JsonObject) {
  const paragraphs = isObject(config.general) ? config.general.paragraphs : undefined;
  if (!Array.isArray(paragraphs)) return '';
  const text = paragraphs.filter(isObject)
    .flatMap(({ textRuns }) => (Array.isArray(textRuns) ? textRuns.map((run) => readText(run, 'value')) : []))
    .join('').trim();
  return text.length > 80 ? `${text.slice(0, 80)}…` : text;
}

function getInforiverTypeName(config: JsonObject, visualType: string) {
  const templateId = readText(config, 'template', 'id').trim();
  if (templateId && !matrixTemplates.has(templateId.toLowerCase())) return getChartName(templateId);
  const isMatrix = templateId || /^inforiver(?:premium|enterprise)/i.test(visualType)
    || matrixSettings.some((key) => config[key] !== undefined);
  if (isMatrix) return 'Inforiver Matrix';
  return visualType ? 'Inforiver visual' : undefined;
}

function getFieldLabels(meta: JsonObject, role: string): string[] {
  const fields = meta[role];
  return Array.isArray(fields) ? fields.map((field) => readText(field, 'label').trim()).filter(Boolean) : [];
}

function describeFields(meta: JsonObject) {
  const rows = getFieldLabels(meta, 'rows').join(', ');
  const columns = getFieldLabels(meta, 'columns').join(', ');
  const values = getFieldLabels(meta, 'values').join(', ');
  const axis = getFieldLabels(meta, 'axis').join(', ');

  if (rows || columns) return [rows && `Rows: ${rows}`, columns && `Columns: ${columns}`].filter(Boolean).join('. ');
  if (values && axis) return `${values} by ${axis}`;
  return [...new Set(Object.keys(meta).flatMap((role) => getFieldLabels(meta, role)))].join(', ');
}

function countItems(value: unknown) {
  return Array.isArray(value) ? value.length : 0;
}

export function describeVisual(visual: JsonObject): VisualSummary {
  const config = isObject(visual.config) ? visual.config : visual;
  const meta = isObject(visual.meta) ? visual.meta : {};
  const visualType = readText(meta, 'visualType').trim();
  const inforiverName = !visualType || isInforiverType(visualType) ? getInforiverTypeName(config, visualType) : undefined;

  return {
    typeName: inforiverName ?? (visualType ? getVisualTypeName(visualType) : 'Unknown visual'),
    title: readText(config, 'visualContainer', 'title', 'text').trim() || getTextBoxText(config) || undefined,
    fields: describeFields(meta),
    page: readText(meta, 'page').trim() || undefined,
    isInforiver: inforiverName !== undefined,
    addedItemCount: countItems(config.dynamicRowConfig) + countItems(config.calculatedColumns),
  };
}

const separator = '\n\n---\n\n';

interface PageSection {
  page: string;
  pageNumber?: number;
  briefs: string[];
}

// The page name is the top heading
function lowerHeadings(markdown: string) {
  let openFence = '';
  return markdown.split('\n').map((line) => {
    const fence = /^\s{0,3}(`{3,}|~{3,})/.exec(line)?.[1];
    if (fence) {
      const closesFence = openFence && fence[0] === openFence[0] && fence.length >= openFence.length;
      if (!openFence) openFence = fence;
      else if (closesFence) openFence = '';
      return line;
    }
    const isHeading = !openFence && /^#{1,5}\s/.test(line);
    return isHeading ? `#${line}` : line;
  }).join('\n');
}

function groupByPage(briefs: VisualBrief[]): PageSection[] {
  const sections: PageSection[] = [];
  for (const { markdown, page = strings.markdownUnknownPage, pageNumber } of briefs) {
    const lastSection = sections.at(-1);
    const isSamePage = lastSection?.page === page && lastSection.pageNumber === pageNumber;
    if (isSamePage) lastSection.briefs.push(lowerHeadings(markdown));
    else sections.push({ page, pageNumber, briefs: [lowerHeadings(markdown)] });
  }
  return sections;
}

export function combineBriefs(briefs: VisualBrief[]): string {
  const hasPages = briefs.some(({ page }) => page);
  if (!hasPages) return briefs.map(({ markdown }) => markdown).join(separator);

  return groupByPage(briefs).map((section) => {
    const heading = `# ${strings.markdownPageHeading.replace('{page}', () => section.page)}`;
    return `${heading}\n\n${section.briefs.join(separator)}`;
  }).join(separator);
}
