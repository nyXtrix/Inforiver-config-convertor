import { isObject, mapValues, readText, undefinedIfEmpty, type JsonObject } from './json';

// App and user state
const runtimeKeys = new Set([
  'appSourceLicence', 'appState', 'auditLog', 'batch', 'canvasMeta', 'categoryIndexMap', 'commonRunTimeProps',
  'createdAt', 'createdVersion', 'cws', 'dataReductionCustomization', 'diagnose', 'drilldownState', 'exportExcelSettings',
  'exportSettings', 'filterContextHash',
  'filterContextHashMap', 'filterContextSettings', 'frequentColors', 'groupIndexMap', 'isEditMode', 'isInFocus',
  'isReadModeConfigModified', 'isSampleReport', 'layoutDimensions', 'layoutSizes', 'license', 'matrixCanvasRuntime',
  'migrationSettings', 'migrationSettingsLegacy', 'noPropChanged', 'performanceModeConfig', 'persistChecker',
  'pbiThemeColor', 'powerBiTheme', 'quickAccessIcons', 'readViewConfig', 'readViewToolbar', 'recentColors', 'rulerMenuOptions', 'rulerMeta',
  'scaleDelta', 'selection', 'tempState', 'toastSettings', 'toolbar', 'toolbarReadViewConfig',
  'useNativeIdForIdGeneration', 'visualConfig', 'visualId', 'visualTemplateGuid', 'warningModal', 'webUrls',
  'wizardComplete',
]);

// Values the model cannot read
const unreadableKeys = new Set([
  'calculatedCells', 'dynamicRowScale', 'formatConfig', 'headerLabelFormat', 'measureAggMap', 'measureColAggMap',
]);

const nestedRuntimeKeys = new Set(['devicePixelRatio', 'enableLogger', 'showWarningToasts']);

const versionKeys = new Set(['version', 'currentVersion']);

const fieldSections = ['meta', 'metadata', 'csvOptions'];

const chartTypeNames = [
  'boxPlot', 'bubbleScatter', 'bullet', 'decompositionTree', 'donut', 'dumbbell', 'executiveFunnel', 'funnel',
  'gantt', 'gauge', 'heatmap', 'histogram', 'kpi', 'lineArea', 'linearGauge', 'lollipop', 'marimekko',
  'networkGraph', 'packedBubble', 'parallelCoordinates', 'pie', 'radar', 'sankey', 'slopegraph', 'swarmPlot',
  'treemap', 'waterfall',
].map((name) => name.toLowerCase());

const smallMultipleKeys = new Set([
  'multiChartTypeTrellis', 'panelRanking', 'panelSorting', 'smallMultipleAppearance', 'trellisColumnSorting',
  'trellisGridResize', 'trellisRowSorting', 'trellisSettings',
]);

const itemSections = new Set(['calculatedColumns', 'customInputColumn', 'dynamicRowConfig', 'manageMeasures']);

const unusedItemKeys = new Set([
  'aggDepMeasures', 'columnId', 'createdAt', 'dataMap', 'deferredRowExcludedMeasure', 'deferredType', 'depMeasures',
  'dimensionId', 'editMode', 'formulaId', 'id', 'isCalculatedMeasure', 'isFormulaPopulate', 'isNumericMeasure',
  'isOriginalMeasure', 'isStoredColumn', 'isStoredRow', 'isTemplateRow', 'isUpdated', 'originIndex', 'pk',
  'updatedAt', 'version', 'versionNumber',
]);

// Removed when the value is still the default
const itemDefaults: Record<string, unknown> = {
  aggregationType: 'sum', allocateOperation: 'by_weight', blendDirection: 'vertical', columnAggregationType: 'sum',
  columnEditMode: 'inBothMode', defaultValueType: 'STATIC_VALUE', disabled: false, enableAllocateParent: true,
  enableSign: false, hidden: false, includeInChart: false, includeToTotal: true, isAggregatedRow: false,
  isDifferedRow: false, isHierarchyColumn: false, isPrivateColumn: false, offset: 0, rowEditMode: 'inBothMode',
  scalingFactor: 'auto', simulationSlider: false, templatePosition: 'auto', visible: true,
};

const switchKeys = ['enabled', 'enable', 'show'];
// showTooltipDecimal: false also turns off tooltipDecimal settings
const switchNamePattern = /^(?:enable|show|use|custom|is|allow)([A-Z]\w{3,})$/;
// columnSpacing: 'off' also turns off columnSpacingValue
const offValues = new Set(['off', 'none', 'clear']);
const otherControlledKeys: Record<string, string[]> = {
  enableVarianceColor: ['positiveColor', 'negativeColor'],
};
const positionKeys = new Set(['x', 'y', 'w', 'h', 'i', 'static', 'width', 'height', 'top', 'left']);

function getSwitchedName(key: string) {
  return switchNamePattern.exec(key)?.[1].toLowerCase();
}

function findSwitchedOffKeys(section: JsonObject): Set<string> {
  const switchedOffKeys = new Set<string>();

  function findOtherKeys(switchKey: string, isControlled: (otherKey: string) => boolean) {
    return Object.keys(section).filter((otherKey) => otherKey !== switchKey && isControlled(otherKey));
  }

  for (const [key, value] of Object.entries(section)) {
    if (value === false) {
      const switchedName = getSwitchedName(key);
      if (!switchedName) continue;
      const controlledKeys = findOtherKeys(key, (otherKey) => otherKey.toLowerCase().includes(switchedName)
        || otherControlledKeys[key]?.includes(otherKey));
      controlledKeys.forEach((controlledKey) => switchedOffKeys.add(controlledKey));
      if (controlledKeys.length) switchedOffKeys.add(key);
    } else if (typeof value === 'string' && offValues.has(value)) {
      const name = key.replace(/(?:Lines?|s)$/, '').toLowerCase();
      findOtherKeys(key, (otherKey) => otherKey.toLowerCase().startsWith(name))
        .forEach((controlledKey) => switchedOffKeys.add(controlledKey));
    }
  }
  return switchedOffKeys;
}

function isSwitchedOff(sectionName: string, section: JsonObject) {
  if (switchKeys.some((key) => section[key] === false)) return true;
  if (!sectionName) return false;

  const lowerSectionName = sectionName.toLowerCase();
  return Object.entries(section).some(([key, value]) => {
    if (value !== false) return false;
    const switchedName = getSwitchedName(key);
    if (switchedName) return lowerSectionName.includes(switchedName);
    return key.length > 3 && lowerSectionName.startsWith(key.toLowerCase());
  });
}

function isForOtherChartType(key: string, visualType: string) {
  if (!visualType.trim()) return false;
  const lowerKey = key.toLowerCase();
  // Matches pieConfig, not pieces
  const chartType = chartTypeNames.find((name) => lowerKey.startsWith(name)
    && (key.length === name.length || /[A-Z]/.test(key.charAt(name.length))));
  return chartType !== undefined && !visualType.includes(chartType.replace(/(chart|plot|graph|tree)$/, ''));
}

function isSame(first: unknown, second: unknown) {
  return JSON.stringify(first) === JSON.stringify(second);
}

function keepDifferences(defaults: JsonObject, settings: unknown): unknown {
  if (!isObject(settings)) return settings;
  return undefinedIfEmpty(mapValues(settings, (value, key) => {
    const defaultValue = defaults[key];
    if (isObject(defaultValue) && isObject(value)) return keepDifferences(defaultValue, value);
    return isSame(defaultValue, value) ? undefined : value;
  }));
}

function removeCopiesOfDefault(section: JsonObject): JsonObject {
  const defaults = section.default;
  if (!isObject(defaults)) return section;
  return mapValues(section, (value, key) => (key === 'default' ? value : keepDifferences(defaults, value)));
}

function keepChosenOptions(section: JsonObject): JsonObject {
  const values = Object.values(section);
  const isListOfChoices = values.every((value) => typeof value === 'boolean') && values.includes(true);
  return isListOfChoices ? mapValues(section, (value) => value || undefined) : section;
}

function removeUnusedSettings(value: unknown, visualType: string, sectionName = ''): unknown {
  if (Array.isArray(value)) {
    const items = value.map((item) => removeUnusedSettings(item, visualType)).filter((item) => item !== undefined);
    return items.length ? items : undefined;
  }
  if (!isObject(value)) return value === null || value === '' ? undefined : value;

  if (isSwitchedOff(sectionName, value)) {
    const hasRowOrder = sectionName === 'rowReorder' && value.rowOrderConfig !== undefined;
    return hasRowOrder ? removeUnusedSettings({ rowOrderConfig: value.rowOrderConfig }, visualType) : undefined;
  }

  const keys = Object.keys(value);
  if (keys.length && keys.every((key) => positionKeys.has(key))) return undefined;

  const switchedOffKeys = findSwitchedOffKeys(value);
  const usedSettings = mapValues(value, (item, key) => {
    const isUnused = switchedOffKeys.has(key) || nestedRuntimeKeys.has(key) || isForOtherChartType(key, visualType);
    return isUnused ? undefined : removeUnusedSettings(item, visualType, key);
  });
  return undefinedIfEmpty(removeCopiesOfDefault(keepChosenOptions(usedSettings)));
}

const comparisonSections = new Set(['appearance', 'commonSettings', 'dataLabel', 'template']);
const comparisonOptionPattern = /^(?:[a-z]*variance[a-z]*|showFC[a-z]*|fcLine[a-z]*)$/i;

function isEmptyList(value: unknown) {
  return Array.isArray(value) && value.length === 0;
}

function getOnlyMeasure(config: JsonObject): JsonObject | undefined {
  const { measureConfig, comparisonMeasureMapping } = config;
  const measures: unknown = isObject(measureConfig) ? measureConfig.config : undefined;
  if (!Array.isArray(measures) || measures.length !== 1) return undefined;

  const measure: unknown = measures[0];
  const usesColumnsAsMeasures = isObject(comparisonMeasureMapping) && comparisonMeasureMapping.columnAsMeasureEnabled === true;
  return isObject(measure) && measure.role === 'AC' && !usesColumnsAsMeasures ? measure : undefined;
}

function removeComparisonOptions(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(removeComparisonOptions);
  if (!isObject(value)) return value;

  return mapValues(value, (item, key) => {
    if (!comparisonOptionPattern.test(key)) return removeComparisonOptions(item);
    const hasColors = key === 'variance' && isObject(item) && item.colors !== undefined;
    return hasColors ? { colors: item.colors } : undefined;
  });
}

function removeUnusedChartOptions(config: JsonObject): JsonObject {
  const measure = getOnlyMeasure(config);
  if (!measure) return config;

  const fields = config.columnFieldsMapping;
  const hasNoPanels = measure.isTrellis !== true
    && isObject(fields) && isEmptyList(fields.row) && isEmptyList(fields.column);
  // Waterfall uses variance options
  const isWaterfall = readText(config, 'template', 'id').toLowerCase().includes('waterfall');

  return mapValues(config, (value, key) => {
    if (hasNoPanels && smallMultipleKeys.has(key)) return undefined;
    return !isWaterfall && comparisonSections.has(key) ? removeComparisonOptions(value) : value;
  });
}

type NamesById = Map<string, string>;

const parentKeys = new Set(['parentId', 'parentGroupId', 'previousRowId']);

// Example: R_Sales.R_4.R_CAL_ROW12
const formulaPathPattern = /(?<![\p{L}\p{N}_])[RGC]_[\p{L}\p{N}_]+(?:\.[RGC]_[\p{L}\p{N}_]+)*/gu;
const nameOrWordPattern = /\[[^\]]*\]|[\p{L}\p{N}_]+/gu;

function getItemName(item: JsonObject): string | undefined {
  const name = [item.label, item.title, item.name].find((text) => typeof text === 'string' && text.trim());
  return typeof name === 'string' ? name.trim() : undefined;
}

function collectNames(config: JsonObject): NamesById {
  const namesById: NamesById = new Map();

  function collect(value: unknown) {
    if (Array.isArray(value)) {
      value.forEach(collect);
    } else if (isObject(value)) {
      const name = getItemName(value);
      if (typeof value.id === 'string' && name && !namesById.has(value.id)) namesById.set(value.id, name);
      Object.values(value).forEach(collect);
    }
  }

  itemSections.forEach((section) => collect(config[section]));
  return namesById;
}

function isUnusedItemSetting(item: JsonObject, key: string) {
  const isUnusedSliderRange = key === 'simulationRange' && item.simulationSlider === false;
  return unusedItemKeys.has(key) || itemDefaults[key] === item[key] || isUnusedSliderRange;
}

function replaceIdsWithNames(settings: JsonObject, config: JsonObject): JsonObject {
  const namesById = collectNames(config);

  function findName(id: string) {
    return namesById.get(id) ?? namesById.get(id.replace(/^CALC_HIERARCHY_MEMBER_/, ''));
  }

  function toReadableName(id: string) {
    return findName(id) ?? id.replace(/__+/g, ' ').trim();
  }

  function replaceInFormula(formula: string) {
    return formula
      .replace(formulaPathPattern, (path) => {
        const ids = path.split('.').flatMap((part) => part
          .replace(/^G_(.+)_G$/, '$1')
          .replace(/^[RGC]_/, '')
          .split('_X_'));
        return `[${ids.map(toReadableName).join(' / ')}]`;
      })
      .replace(nameOrWordPattern, (word) => {
        const name = findName(word);
        return name ? `[${name}]` : word;
      })
      .replace(/\s+/g, ' ');
  }

  function replaceInText(text: string, key: string, isInsideItem: boolean) {
    if (isInsideItem && parentKeys.has(key)) return toReadableName(text);
    return findName(text) ?? (key === 'formula' ? replaceInFormula(text) : text);
  }

  function replaceInObject(object: JsonObject, isInsideItem: boolean): JsonObject {
    const newKeys = Object.keys(object).map((key) => findName(key) ?? key);
    // Keep the ID when names repeat
    const hasDuplicateNames = new Set(newKeys).size < newKeys.length;

    return Object.fromEntries(Object.entries(object)
      .filter(([key]) => !isInsideItem || !isUnusedItemSetting(object, key))
      .map(([key, value]) => {
        const name = findName(key);
        const nameWithId = hasDuplicateNames && name ? `${name} (${key})` : name;
        return [nameWithId ?? key, replaceIn(value, key, isInsideItem || itemSections.has(key))];
      }));
  }

  function replaceIn(value: unknown, key: string, isInsideItem: boolean): unknown {
    if (typeof value === 'string') return replaceInText(value, key, isInsideItem);
    if (Array.isArray(value)) return value.map((item) => replaceIn(item, key, isInsideItem));
    return isObject(value) ? replaceInObject(value, isInsideItem) : value;
  }

  return replaceInObject(settings, false);
}

const personKeyPattern = /^(?:creator|(?:created|updated|modified)by)/i;
const rowPersonKeys = new Set(['email', 'useremail', 'username']);
const formattingRulesPattern = /^cf|conditional/i;

// Names and emails must not reach the model
function removePeople(object: JsonObject, isInsideRows = false): JsonObject {
  function removeFrom(value: unknown, isRow: boolean): unknown {
    if (Array.isArray(value)) return value.map((item) => removeFrom(item, isRow));
    return isObject(value) ? removePeople(value, isRow) : value;
  }

  return mapValues(object, (value, key) => {
    const isPerson = personKeyPattern.test(key) || (isInsideRows && rowPersonKeys.has(key.toLowerCase()));
    return isPerson ? undefined : removeFrom(value, isInsideRows || key === 'dynamicRowConfig');
  });
}

function removeEmptyValues(value: unknown): unknown {
  if (Array.isArray(value)) {
    const items = value.map(removeEmptyValues).filter((item) => item !== undefined);
    return items.length ? items : undefined;
  }
  if (isObject(value)) return undefinedIfEmpty(mapValues(value, (item) => removeEmptyValues(item)));
  return value === null || value === '' ? undefined : value;
}

function collectWords(value: unknown, skippedSection: unknown, words = new Set<string>()): Set<string> {
  if (value === skippedSection) return words;
  if (typeof value === 'string') {
    words.add(value);
  } else if (Array.isArray(value)) {
    value.forEach((item) => collectWords(item, skippedSection, words));
  } else if (isObject(value)) {
    Object.entries(value).forEach(([key, item]) => {
      words.add(key);
      collectWords(item, skippedSection, words);
    });
  }
  return words;
}

// A rule is inactive when its measure is not used
function markInactiveRules(settings: JsonObject, cleanedConfig: JsonObject) {
  for (const [key, section] of Object.entries(settings)) {
    if (!formattingRulesPattern.test(key) || !isObject(section) || !Array.isArray(section.rules)) continue;

    const usedWords = collectWords(cleanedConfig, section);
    section.rules = section.rules.map((rule: unknown) => {
      if (!isObject(rule)) return rule;
      const measures = [rule.basedOn, rule.highlightedMeasure].filter((measure) => typeof measure === 'string');
      const isActive = !measures.length || measures.some((measure) => usedWords.has(measure));
      if (isActive) return rule;
      return { displayName: rule.displayName ?? rule.name, inactive: `based on ${measures.join(', ')}, which is not bound` };
    });
  }
}

function getVisualType(visual: JsonObject, config: JsonObject) {
  return [
    readText(visual, 'meta', 'visualType'),
    readText(visual, 'templateConfig', 'template'),
    readText(config, 'template', 'id'),
    readText(config, 'template', 'chartType'),
    readText(config, 'template', 'rendererType'),
    readText(config, 'template', 'actualChartType'),
    readText(config, 'chartsMode', 'visualMode'),
  ].join(' ').toLowerCase().replace(/[_-]/g, '');
}

function removeAppState(config: JsonObject, isWholeVisual: boolean): JsonObject {
  const isChartMode = readText(config, 'chartsMode', 'visualMode') === 'CHART';
  return mapValues(config, (value, key) => {
    const isAppState = runtimeKeys.has(key) || unreadableKeys.has(key) || (isChartMode && key === 'secondaryVisualsState');
    const isHandledSeparately = isWholeVisual && (versionKeys.has(key) || fieldSections.includes(key));
    return isAppState || isHandledSeparately ? undefined : value;
  });
}

export function isInforiverType(visualType: string) {
  return /^(?:inforiver|debugVisual)/i.test(visualType);
}

export function cleanVisualConfig(originalVisual: JsonObject, isInforiver: boolean): JsonObject {
  const visual = removePeople(originalVisual);
  // Other visuals save only changed settings, so all of them matter
  if (!isInforiver) return mapValues(visual, removeEmptyValues);

  // Pasted visuals have settings at the top level
  const config = isObject(visual.config) ? visual.config : visual;
  const fields = mapValues(
    Object.fromEntries(fieldSections.map((section) => [section, visual[section]])),
    (value) => removeEmptyValues(value),
  );
  const settings = removeUnusedSettings(
    removeUnusedChartOptions(removeAppState(config, config === visual)),
    getVisualType(visual, config),
  );
  if (!isObject(settings)) return fields;

  markInactiveRules(settings, { ...fields, config: settings });
  return { ...fields, config: replaceIdsWithNames(settings, config) };
}
