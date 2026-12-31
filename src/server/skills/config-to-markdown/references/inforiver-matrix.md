# Inforiver Matrix

## Template

```text
# Recreate this Inforiver Matrix in Plan

<One or two sentences: the row, column, and value fields, and the names of the added items.>

## Fields
- Row: <label> (<unifiedName>, <kind>)
- Column: <label> (<unifiedName>, <kind>)
- Value: <label> (<unifiedName>, <kind>)

## Added rows and columns
- **<name>**: <details, see rule 2>

## Totals
- Row grand total: <totalUtility.rowGrandTotal>, position <totalUtility.rowGrandTotalPosition>
- Column grand total: <totalUtility.columnGrandTotal>, position <totalUtility.columnGrandTotalPosition>
- Row subtotal position: <totalUtility.rowSubTotalPosition>
- Column subtotal position: <totalUtility.columnSubTotalPosition>
- Titles: grand total "<totalCustomTitle.grandTotalTitle>", column grand total "<totalCustomTitle.columnGrandTotalTitle>"
- Suffixes: total column "<totalCustomTitle.totalColumnSuffix>", split total row "<totalCustomTitle.splitTotalRowSuffix>"

## Conditional formatting
- **<displayName>**: <details, see rule 3>
- Saved but not working: <names of the inactive rules>

## Settings

### Layout and title
- Layout: <layout>
- Title: position <containerPosition>, alignment <align>, content <text of content without HTML>

### Theme and grid
- Theme: <currentThemeType.themeType>
- Semantic colors: positive <pbiSemanticColor.positive>, negative <pbiSemanticColor.negative>, neutral <pbiSemanticColor.neutral>
- Grid background: <gridStyles.gridBackground>
- Major grid lines: <gridStyles.majorGridLines>
- Horizontal minor grid lines: <gridStyles.horizontalMinorGridLines>, <gridStyles.horizontalMinorGridColor>
- Vertical minor grid lines: <gridStyles.verticalMinorGridLines>, <gridStyles.verticalMinorGridColor>
- Header grid lines: <gridStyles.headerGridLines>
- Compact split line: <gridStyles.compactSplitLine>, <gridStyles.compactSplitLineColor>
- Grid border: <gridStyles.gridBorderLine>, <gridStyles.gridBorderLineColor>, width <gridStyles.gridBorderLineWidth>
- Indent: <gridStyles.indentSpacing>
- Expand and collapse: rows <gridStyles.showExpandCollapse>, columns <gridStyles.showColumnExpandCollapse>
- Chart scale: <globalStyles.chartScale>

### Text
- Font: <globalStyles.fontFamily>, size <globalStyles.fontSize>, color <globalStyles.textColor>
- Header: height <globalStyles.headerHeight>, size <globalStyles.headerFontSize>, color <globalStyles.headerFontColor>
- Row height: <globalStyles.rowHeight>
- Font weight: row hierarchy <globalStyles.hierarchyfontWeight>, column hierarchy <globalStyles.columnHierarchyFontWeight>, subtotals <globalStyles.subTotalFontWeight>

### Number formatting
- Decimals: values <numberFormatting.noOfDecimal>, percentages <numberFormatting.noOfDecimalPercent>, data labels <numberFormatting.dlIBCSNoOfDecimal>
- Separators: thousands "<numberFormatting.thousandSeperator>", decimal "<numberFormatting.decimalSeperator>"
- Positive format: "<numberFormatting.positiveValueFormat>"
- Negative format: "<numberFormatting.negativeValueFormat>"
- IBCS: <numberFormatting.ibcsformat>
- Scaling: <numberFormatting.scalingFactor>
- Show scaling unit: <numberFormatting.showScalingUnit>
- Null shown as: <numberFormatting.showNullAs>
- Zero shown as: <numberFormatting.showZeroAs>
- Semantic formatting: <numberFormatting.semanticFormatting>
- Number colors: positive <numberFormatting.positiveValueColor>, negative <numberFormatting.negativeValueColor>

### Interaction
- Footer: <miscellaneous.enableFooter>
- Pagination: <pagination.enable>, <pagination.pageRowCount> rows per page
- Selection note: <selectionDataNote.enable>, shows <names in selectionDataNote.aggregateOption>
- Insert rows in read mode: <insertRowsConfig.allowInReadMode>
- Dates sort in time order: rows <timeSort.isRowTimeSort>, columns <timeSort.isColumnTimeSort>
- Saved row order: <names in rowReorder.rowOrderConfig>
```

## Rules

1. **Fields.** Read `meta` first. If there is no `meta`, read `metadata` or `csvOptions`. If those are
   missing too, read `manageMeasures`, but skip its entries that have a `columnType`. Write one line
   for each field. If there is no row or column field, write `- Row and column fields: not in the
   configuration`.

2. **Added rows and columns.** Look in `calculatedColumns`, `customInputColumn`, and
   `dynamicRowConfig`. Write one bullet for every item, including items inside groups. Do not skip
   any. `customInputColumn` repeats columns from `calculatedColumns`, so write one bullet for both.
   In the bullet, write these details when they are on that item:
   - Type: `OPTIONS_COLUMN` is "select input". `NUMBER_COLUMN` is "number input", but if it has
     a `formula`, write "calculated column".
   - Group: `parentId` or `parentGroupId`, or the name of the group it is in.
   - Formula: copy it exactly.
   - Options: each `displayName` with its `color` and `icon`. Add "single selection" if
     `isMultiSelect` is false, or "multiple selection" if it is true. Add `optionStyle`.
   - Default value: `defaultValue`.
   - Based on: `selectedMeasure.measureLabel`. This is not a new column.
   - Allowed range: `meta.range`, or `minValue` and `maxValue`. Only number inputs have it.
   - Aggregation: `aggregation`.
   - Slider range: `simulationRange`, if `simulationSlider` is true.

3. **Conditional formatting.** If a rule has `inactive`, write only its name in the "Saved but not
   working" line. For every other rule write:
   - Applies to: the name of `highlightedMeasure`.
   - Condition: `basedOn`, `operator`, and `comparisonValue`. For example, `Number >= 0`.
   - Text color: `color`, only if `applyTextColor` is true.
   - Background: `background`, only if `applyBackgroundColor` is true.
   - Icon: `icon`, only if `isIconPresent` is true.
   - Write nothing else about the rule.

4. **Number colors.** Keep this line only if `semanticFormatting` is true.

5. **Other parts.** If the configuration has a filter, a sort, or a frozen row or column, add one line
   for it under Interaction.

## Example

These lines show the style. Do not copy their values.

```text
- **Status**: select input, single selection, options Open (#00AA00, check) and Closed (#AA0000, cross), style chip, default value Orders.Status, aggregation sum, slider range -50 to 50
- **Discount**: number input, based on Total Cost, allowed range 0 to 40, aggregation average
- **Margin**: group Ratios, formula [Profit] / [Cost]

- **High cost**: applies to Total Cost, condition Total Cost > 500, text color #FFFFFF, background #AA0000
```
