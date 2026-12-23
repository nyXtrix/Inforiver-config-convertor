import strings from '../../constant/en-us.json';
import { listZipEntries, readZipEntry, type ZipEntry } from '../../lib/utils/zipReader';
import type { PbixField, PbixVisual } from '../../types/pbix.types';

export class PbixInputError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PbixInputError';
  }
}

type JsonObject = Record<string, unknown>;

// Inforiver Analytics+ data roles (ap-pbi-client capabilities.json) mapped to meta keys.
const roleKeys: Record<string, string> = {
  category: 'axis',
  group: 'groups',
  ameasure: 'values',
  tmeasure: 'tooltipMeasures',
  textmeasure: 'tooltipText',
  othermeasure: 'otherFields',
};

const visualPathPattern = /^Report\/definition\/pages\/([^/]+)\/visuals\/([^/]+)\/visual\.json$/;
const pagePathPattern = /^Report\/definition\/pages\/([^/]+)\/page\.json$/;

function isObject(value: unknown): value is JsonObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

async function readJson(file: Blob, entry: ZipEntry): Promise<unknown> {
  return JSON.parse(new TextDecoder().decode(await readZipEntry(file, entry)));
}

/** Power BI stores each hidden property as a single-quoted string literal, e.g. `'{"a":1}'`. */
function decodeLiteral(property: unknown): unknown {
  const value = (property as { expr?: { Literal?: { Value?: unknown } } })?.expr?.Literal?.Value;
  if (typeof value !== 'string') return value;
  const text = value.startsWith("'") && value.endsWith("'") ? value.slice(1, -1).replace(/''/g, "'") : value;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

function readFields(queryState: JsonObject): JsonObject {
  const meta: JsonObject = {};
  for (const [role, binding] of Object.entries(queryState)) {
    const projections = isObject(binding) && Array.isArray(binding.projections) ? binding.projections : [];
    const fields: PbixField[] = projections.filter(isObject).map((projection) => ({
      unifiedName: String(projection.queryRef ?? ''),
      label: String(projection.displayName ?? projection.nativeQueryRef ?? projection.queryRef ?? ''),
      kind: isObject(projection.field) ? Object.keys(projection.field)[0] ?? '' : '',
    }));
    meta[roleKeys[role] ?? role] = fields;
  }
  return meta;
}

/** Extracts Inforiver Analytics+ visuals from a PBIX saved in the enhanced report format (PBIR). */
export async function extractPbixVisuals(file: Blob): Promise<PbixVisual[]> {
  let entries: ZipEntry[];
  try {
    entries = await listZipEntries(file);
  } catch {
    throw new PbixInputError(strings.pbixInvalid);
  }

  if (!entries.some((entry) => visualPathPattern.test(entry.name) || pagePathPattern.test(entry.name))) {
    throw new PbixInputError(entries.some((entry) => entry.name === 'Report/Layout') ? strings.pbixLegacyFormat : strings.pbixInvalid);
  }

  const pageNames = new Map<string, string>();
  const pageOrder: string[] = [];
  for (const entry of entries) {
    const match = pagePathPattern.exec(entry.name);
    if (!match) continue;
    const page = await readJson(file, entry);
    pageNames.set(match[1], isObject(page) && typeof page.displayName === 'string' ? page.displayName : match[1]);
  }
  const pagesEntry = entries.find((entry) => entry.name === 'Report/definition/pages/pages.json');
  if (pagesEntry) {
    const pages = await readJson(file, pagesEntry);
    if (isObject(pages) && Array.isArray(pages.pageOrder)) pageOrder.push(...pages.pageOrder.map(String));
  }

  const orderedPageIds = [...new Set([...pageOrder, ...pageNames.keys()])];
  const pageNumber = (id: string) => {
    const index = orderedPageIds.indexOf(id);
    return index < 0 ? undefined : index + 1;
  };

  const visuals: { pageId: string; y: number; x: number; visual: PbixVisual }[] = [];
  for (const entry of entries) {
    const match = visualPathPattern.exec(entry.name);
    if (!match) continue;

    const container = await readJson(file, entry);
    if (!isObject(container) || !isObject(container.visual)) continue;
    const { visual } = container;
    const objects = isObject(visual.objects) ? visual.objects : {};
    const hidden = Array.isArray(objects.hiddenProperties) ? objects.hiddenProperties[0] : undefined;
    const properties = isObject(hidden) && isObject(hidden.properties) ? hidden.properties : undefined;
    if (!properties?.template) continue;

    const config: JsonObject = {};
    for (const [key, property] of Object.entries(properties)) config[key] = decodeLiteral(property);
    const query = isObject(visual.query) && isObject(visual.query.queryState) ? visual.query.queryState : {};
    const pageName = pageNames.get(match[1]) ?? match[1];
    const position = isObject(container.position) ? container.position : {};

    visuals.push({
      pageId: match[1],
      x: Number(position.x) || 0,
      y: Number(position.y) || 0,
      visual: { config, meta: { source: 'pbix', page: pageName, pageNumber: pageNumber(match[1]), ...readFields(query) } },
    });
  }

  if (!visuals.length) throw new PbixInputError(strings.pbixNoVisuals);

  const pageIndex = (id: string) => {
    const index = orderedPageIds.indexOf(id);
    return index < 0 ? Number.MAX_SAFE_INTEGER : index;
  };
  visuals.sort((a, b) => pageIndex(a.pageId) - pageIndex(b.pageId) || a.y - b.y || a.x - b.x);
  return visuals.map(({ visual }) => visual);
}
