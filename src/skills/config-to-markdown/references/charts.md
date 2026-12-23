# Charts

Apply only when the routed visual family is **Chart**. Inforiver configs contain default sections
for every chart type; describe only sections that belong to the current template and are enabled
or changed.

## 1. Identify the chart

Use `config.template.id` (also mirrored in `config.columnChart.chartMeta.currentTemplate`) and
`config.appearance.charts.chartOrientation`.

| Template ID pattern | Plain-language name |
| --- | --- |
| `COLUMN_VERTICAL` / `COLUMN_HORIZONTAL` | Column chart / Bar chart |
| `COLUMN_INTEGRATED_*`, `LINE_INTEGRATED`, `AREA_INTEGRATED` | Integrated variance column/bar/line/area chart |
| `LINE`, `AREA`, `BASELINE_LINE`, `BASELINE_AREA` | Line / Area / Baseline line / Baseline area chart |
| `STACKED_*`, `PERCENTAGE_STACKED_*` | Stacked / 100% stacked (column, bar, line, area, waterfall, Marimekko) chart |
| `CLUSTER_*` | Clustered column/bar/line/area chart |
| `COLUMN_ADDITIONAL_MEASURE_*`, `COLUMN_ADDITIONAL_MULTIPLE_AXIS_*` | Combo chart (column with additional column/line/area measure, or multiple axes) |
| `WATERFALL_*`, `COLUMN_WATERFALL_*`, `SIDE_BY_SIDE_WATERFALL`, `*BREAKDOWN_WATERFALL_*`, `PAIRED_WATERFALL_*` | Waterfall variants (single measure, variance, column + waterfall, side by side, breakdown, measure breakdown, paired, stacked/cluster breakdown) |
| `SIDE_BY_SIDE_BAR`, `PIN_*`, `TORNADO_BAR`, `WIN_AND_LOSS_*`, `CONDITIONAL_BAR_*` | Side-by-side bar / Pin (lollipop) / Tornado / Win-loss / Conditional bar chart |
| `MARIMEKKO_*`, `PERCENTAGE_MARIMEKKO_*`, `STACKED_RIBBON_COLUMN_*` | Marimekko / Ribbon chart |
| `IBCS_BULLET_*`, `XVIZ_BULLET_*`, `QUALITATIVE_BULLET_*`, `COMPARATIVE_BULLET_*`, `PROGRESS_CHART_*` | Bullet / Progress chart |
| `PIE_CHART`, `DONUT_CHART`, `VARIABLE_PIE_CHART`, `SUNBURST_CHART`, `RADIAL_BAR_CHART` | Pie / Donut / Variable pie / Sunburst / Radial bar chart |
| `ANGULAR_GAUGE`, `LINEAR_GAUGE_*` | Angular / Linear gauge |
| `SCATTER_PLOT`, `BUBBLE_PLOT`, `QUADRANT_PLOT`, `PACKED_BUBBLE`, `SWARM_PLOT_*` | Scatter / Bubble / Quadrant / Packed bubble / Swarm plot |
| `DOT_PLOT_*`, `RANGE_PLOT_*`, `ARROW_PLOT_*`, `DUMBBELL_*` | Dot / Range / Arrow / Dumbbell plot |
| `HISTOGRAM`, `BOX_PLOT_VERTICAL` | Histogram / Box plot |
| `FUNNEL`, `EXECUTIVE_FUNNEL_*`, `SANKEY_*`, `TREE_MAP`, `DECOMPOSITION_TREE`, `NETWORK_GRAPH` | Funnel / Executive funnel / Sankey / Tree map / Decomposition tree / Network graph |
| `RADAR_CHART`, `SLOPE_GRAPH`, `PARALLEL_COORDINATES` | Radar / Slope graph / Parallel coordinates |

- Suffix `_VERTICAL` → vertical; `_HORIZONTAL` → horizontal (bars). Use the same name in the
  title and description.
- Small multiples (trellis) is active **only** when `config.template.rendererType` is
  `smallMultiplesChart`. Then call it "small multiples of <chart>". Otherwise never describe
  trellis, even though `trellisSettings` and `smallMultipleAppearance` always exist with defaults.

## 2. Fields

Use `meta` as the source of truth; show label and unified name.

- `meta.axis` → **Axis / Category** (in order; mention hierarchy levels when more than one).
- `meta.groups` → **Legend / Group (series)**.
- `meta.measures` keyed by role:
  `AC` Actual, `PY` Previous year, `PL` Plan, `FC` Forecast, `TT` Tooltip,
  `TXT` Text, `BP`/`BPN`/`OBP` Box-plot measures, `OTHERS` Other, `VA*` Value.
  Numbered roles (`AC1`, `PY2`, …) are additional measures of that role.
- `meta.others` → **Other / Tooltip** fields.
- From `config.measureConfig.config`, add per measure only non-default facts: rendered chart
  type (`chart`, for example `groupedBar`, `line`, `area`), secondary axis (`yAxis: yAxis2`),
  hidden (`isVisible: false`), or a calculated formula (`calcFormula` non-empty).
- Omit empty roles.

PBIX input (`meta.source` is `pbix`):
- `meta.axis` → **Axis / Category**; `meta.groups` → **Legend / Group (series)**.
- `meta.values` are the bound measures in field-well order. Assign each its measure role by
  matching position with `config.measureConfig.config` sorted by `order` (for example the first
  value gets the role of the entry with `order: 0`). If the counts differ, list them as
  **Values** without roles and add a Note.
- `meta.tooltipMeasures` / `meta.tooltipText` → **Tooltip**; `meta.otherFields` → **Other**.
- Treat any other `meta` array as fields under its key name. Do not report `meta.page` as a field.

## 3. Settings groups

Write the groups below in this order. Omit a group when nothing in it is enabled or changed.

### Layout and theme
- Orientation and theme (`config.appearance.charts.theme`, for example `ibcs` → IBCS,
  `whiteAndBlue` → White and blue). Name custom themes from `config.theme.customThemes`.
- Chart background (`chartBackground`) when not `#ffffff`; bar transparency, border width/style
  when non-zero; `individualColor` / `individualCategoryColor` when `true`.
- Series and category colors only when set in `measuresStyle`, `groupStyle`, `categoryStyle`,
  `categoryColorMap`, or `groupColorMap` for **bound** measures/groups/categories.

### Title
From `config.chartCustomTitle`: hidden (`showTitle: false`) or custom text (`customTitle`) and
alignment; ignore when default.

### Variance (IBCS)
For charts with comparison measures (PY/PL/FC): from `config.appearance.charts.variance` the
positive/negative/neutral colors, display (`varianceDisplay`), `invertColor` when `true`;
from `config.dataLabel` the variance label format (`varianceFormat`). From
`config.commonSettings`: `showFCAsComparison`, `applyPLAsNull`, `varianceLabelType` when set.
Include the FC line (`appearance.charts.showFCLine`) only when FC is bound.

### Data labels
From `config.dataLabel.labelStyle.default` and per-measure entries for bound measures:
`enabled`, `display` (all/limited/minMax…), `position`, font color/size, outlier highlighting
(`outlier`, `outlierPercentage`, `outlierColor`) when enabled. `combinedLabel` when `true`.
Category/series label display from `categorySeriesDisplay` only when changed.

### Legend and series labels
From `config.legendSettings` only when `enabled` is `true`: layout, alignment, title text,
color-scale legend (`showCfLegend`). Series labels from `config.seriesLabels.labels` /
`appearance.charts.seriesLabel` when shown.

### Axes
- **Category axis** (`config.xAxis`): hidden (`enabled: false`), label rotation, word wrap,
  label display/density, reversed order, axis title text, group lines.
- **Value axis** (`config.yAxis.yAxis1`, `yAxis2`, `multipleYAxis`): shown/hidden (`display`),
  scale type (`linear`/`logarithmic`), position, title text, prefix/suffix, custom min/max when
  `customMinMax.enabled`, gridlines when enabled, reversed axis, axis ranges when enabled.
  Mention `yAxis2` only when `enabled` is `true`.
- **Linear X axis** (`config.linearXAxis`) only for scatter/bubble/histogram-style charts.
- **Axis break** (`config.axisBreak.axisBreak: true` → with `axisBreakPercent`;
  also `commonSettings.showAxisBreak`).
- If a chart-specific responsive section (for example
  `config.columnChart.chartMeta.responsiveDesign`) differs, add a Note.

### Totals and averages
From `config.totalAvgSeries`: `total.enabled` and/or `average.enabled` with position and
scaling; label text from `config.aggregateSeries` (`totalText`, `averageText`) when shown.

### Sorting
From `config.sorting`: sort field label and direction. If `isDefaultValue` is `true`, write
"Default sort: …". Include `advancedSorting`, `stackedSorting`, or `panelSorting` only when
they apply to this template and are changed.

### Ranking
From `config.ranking` only when `enabled` is `true`: Top/Bottom (`type`), count (`noOfItems`),
ranked by (`filterBy` label), "Others" shown (`showOthers`), Others color only when
`customOthersColor` is `true`. Same rules for `stackRanking`, `panelRanking`,
`nestedCategoryRanking`, `breakDownRanking`, `slopeRanking` when they apply and are enabled.

### Filtering
From `config.filtering.filters`: each filter's category, type, and values/range.

### Analytics
Check each list under `config.analytics`: `referenceLine`, `referenceBand`, `errorBar`,
`trendLine`, `additionalSeries`, and object `connectorLine`. Include **only items with
`enabled: true`**. For each: type (average, constant, percentile, median, min, max, std dev,
time series), based-on measure, value (`constValue`, `percentile`, `stddev`), orientation,
label text, line style/width, color, band range and fill.
Also include, when enabled:
- **Deviation / difference lines** (`config.deviationLine.enabled`): label type, arrow style,
  colors.
- **Comparison bands** (`config.comparisonBand.enabled`): number of bands, compared series,
  color scheme.
- **Category deviation** (`commonSettings.showCategoryDeviation`).
If everything is disabled, omit this group.

### Number formatting
From `config.numberFormatting` when `enabled` is `true`. Report every item explicitly:
- Scaling (`scalingFactor`) and where the unit is shown (`showScalingUnit`,
  `displayScalingIn`); custom unit labels only when `isCustomUnitLabel` is `true`.
- Decimals for values (`noOfDecimal`) and for percentages (`noOfDecimalPercent`).
- Thousands separator (`thousandSeparator`, literal; a single space → "space") and decimal
  separator (`decimalSeparator`).
- Prefix/suffix only when non-empty.
- IBCS format (`ibcsformat`) and semantic formatting (`semanticFormatting`) when `true`.
- Positive/negative value colors and formats **only when `showValueColor` is `true`**.
- `showNullAs` / `showZeroAs` only when not the defaults (`hidden`, `0`).
- `enforceSign`, `showInPP`, `showInBPS` when `true`; enabled entries under `customFormat`.

Number formatting never contains color scales or rule colors; those belong to Conditional
formatting.

### Conditional formatting
From `config.cfProps.rules`. Include **each rule with `enabled: true`** as its own bullet named
by `displayName`, and report:
- Rule type (`ruleType`: `colorScale`, `rule`, …) and applies-to measure labels
  (`applyToOptions` or `basedOn`); "totals excluded" when `excludeTotal` is `true`.
- For `colorScale`: scheme name (`colorScheme.selectedColorScheme`), number of ranges
  (`colorScheme.numberOfRanges`), the hex colors in `colorScheme.colors` in order, scale type
  (`colorScaleApplyTo`: `seq` → sequential, `div` → diverging, `qual` → qualitative,
  `continuous` → continuous, `*ColorSafeBlind` → color-blind safe), `invertColor` when `true`.
  Do not list `targetValues`, `iconGroupValues`, or `textGroupValues` for a color scale.
- For `rule`: every condition as "<measure label> <operator> <comparisonValue>", the value
  type (`valueType`), how conditions combine (`conditionalOperator`) when more than one, and
  the style: `color` hex, plus bold/italic/underline/icon/shape only when set.
- Never merge different rules into one bullet and never invent thresholds or colors.

### Interaction and display
Only when changed: zoom/scroll (`config.zoomAndScroll`), data table below chart
(`config.dataTable.enabled`), highlight behaviour, tooltips (`enableSharedTooltip`,
`varianceInTooltip`), expand/collapse, null/zero suppression and `treatNullAsZero` from
`config.commonSettings`, and annotations (`config.annotation.annotations` non-empty).

### Small multiples (trellis)
Only when `config.template.rendererType` is `smallMultiplesChart`. Report:
- **Panel source:** the field(s) that split panels (the Group field in `meta.groups`), or
  "measures as panels" when measures in `config.measureConfig.config` have `isTrellis: true`.
  Row/column matrix trellis when `config.multiChartTypeTrellis.row` / `.column` are non-empty;
  per-panel chart types from `multiChartTypeTrellis.individual` (each entry's `templateId`).
- **Layout** (`config.trellisSettings`): `gridLayout` (grid, gridWithOutlier, gridVariedRow,
  gridVariedColumn, gridVariedPanel, singleRow, singleColumn, compactGrid, gridVariedTable,
  compactCard), `gridSize` rows × columns, `isResponsiveGrid`, `compactGridFillType` for
  compact grid, `display` (auto/pagination/scroll) with pagination type and alignment,
  custom panel size when `customPanelSize.enabled`.
- **Scale and axes:** `panelScale` (auto/uniform/individual), shared X axis (`xAxis`: all, top,
  bottom, topBottom, first, firstLast, stickyTop, stickyBottom) and Y axis (`yAxis`: all,
  stickyLeft, stickyRight, stickyLeftRight), `uniformBarWidth` when `true`.
- **Summary panels:** `averagePanel.enabled` / `totalPanel.enabled` with background color and
  position (`avgTotalPanelPosition`).
- **Panel ranking/sorting:** `config.panelRanking` when `enabled` (type, count, by measure,
  Others label) and `config.panelSorting` when `isDefaultValue` is `false`.
- **Panel appearance** (`config.smallMultipleAppearance`) only when `isDefault` is `false` or
  values differ: title format and position, background (all/alternate colors), border
  (position, color, style, thickness, radius), accent bar, shadow, spacing.
- **Conditional formatting on panels:** for enabled `cfProps` rules, include `trellisApplyTo`
  targets (chart, background, title) and the trellis background/title colors and icon only
  when trellis is active.

### Chart-type-specific settings
Include only the section that matches the template, and only changed or meaningful values:
- Line/area: `appearance.charts.lineArea` (line type, markers, thickness, fill).
- Waterfall: `appearance.charts.waterfall`, `config.waterfallTotalLabels`.
- Marimekko / Ribbon: `appearance.charts.marimekko`, `appearance.charts.ribbon`.
- Bullet / Progress: `config.bulletConfig`.
- Pie / Donut / Sunburst: `config.pieChartSettings`.
- Gauge: `config.gaugeConfig`.
- Scatter / Bubble / Quadrant / Swarm / Packed bubble: `appearance.charts.bubbleScatter`,
  `config.quadrant`, `appearance.charts.swarmPlot`, `appearance.charts.packedBubble`.
- Histogram: `config.histogram` (bucket type/count, bins, cumulative bar).
- Box plot: `config.boxPlotConfig` (whiskers, median, mean line, outliers).
- Funnel: `config.funnel`. Sankey: `appearance.charts.sankey`. Tree map: `config.treeMap`.
  Radar: `config.radar`. Network graph: `config.networkGraph`.
  Decomposition tree: `config.decompositionTree`. Slope: `appearance.charts.slopegraph`.
  Parallel coordinates: `appearance.charts.parallelCoordinates`.

## Ignore for charts
- Sections for other chart types than the current template (for example `funnel`, `radar`,
  `treeMap`, `histogram`, `quadrant`, `boxPlotConfig`, `bulletConfig` on a column chart).
- Table, Gantt, card, KPI, storyboard, and landing-page sections.
- `othersColorConfig` and color maps for roles that are not bound.
- Runtime state: `appState`, `tempState`, `persistChecker`, `license`, `selection`,
  `chartSettings.buildDetails`, `canvasMeta`, `layoutDimensions`, index/state maps, `batch`,
  `webUrls`, `toolbar`, IDs and random keys.
