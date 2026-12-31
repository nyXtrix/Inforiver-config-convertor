# Inforiver Charts

## Template

```text
# Recreate this <chart type> in Plan

<One or two sentences: the chart type, the fields, the sorting, and any reference line.>

## Fields
- Category: <label> (<unifiedName>, <kind>)
- Value: <label> (<unifiedName>, <kind>)
- Legend: <label> (<unifiedName>, <kind>)
- Small multiples: <label> (<unifiedName>, <kind>)
- Tooltip: <label> (<unifiedName>, <kind>)

## Settings

### Chart
- Type: <chart type>
- Theme: <appearance.charts.theme>
- Background: <appearance.charts.chartBackground>
- Font: <appearance.charts.globalFontStyle.fontFamily>

### X axis
- Labels: <xAxis.label.enabled>, color <xAxis.label.fontColor>, rotation <xAxis.label.rotation>
- Title: <xAxis.title.enabled>, color <xAxis.title.fontColor>, bold <xAxis.title.isBold>
- Position: <xAxis.position>
- Group lines: <xAxis.groupLine.enabled>, <xAxis.groupLine.color>, width <xAxis.groupLine.width>, <xAxis.groupLine.type>
- Grid lines: <xAxis.gridLine.enabled>, <xAxis.gridLine.color>, width <xAxis.gridLine.width>, <xAxis.gridLine.type>
- Inner padding: <xAxis.innerPadding>

### Y axis
- Scale: <yAxis.yAxis1.scaleType>
- Labels: <yAxis.yAxis1.label.enabled>, color <yAxis.yAxis1.label.fontColor>
- Title: <yAxis.yAxis1.title.enabled>, color <yAxis.yAxis1.title.fontColor>
- Position: <yAxis.yAxis1.position>
- Grid lines: <yAxis.yAxis1.gridLine.enabled>, <yAxis.yAxis1.gridLine.color>, width <yAxis.yAxis1.gridLine.width>, <yAxis.yAxis1.gridLine.type>
- Minimum: <yAxis.yAxis1.customMinMax.customMin>
- Maximum: <yAxis.yAxis1.customMinMax.customMax>

### Data labels
- Show: <dataLabel.labelStyle.default.enabled>, display <dataLabel.labelStyle.default.display>, position <dataLabel.labelStyle.default.position>
- Font: size <dataLabel.labelStyle.default.fontSize>, color <dataLabel.labelStyle.default.fontColor>
- Contrast color: <dataLabel.labelStyle.default.contrastColor>
- Series name in label: <dataLabel.labelStyle.default.isSeriesDisplay>
- Category name in label: <dataLabel.labelStyle.default.isCategoryDisplay>

### Colors
- <value label>: fill <fillColor>, border <borderColor>, border width <borderWidth>, highlight <highlightColor>
- Semantic colors: positive <appearance.charts.variance.colors.positive>, negative <appearance.charts.variance.colors.negative>, neutral <appearance.charts.variance.colors.neutral>

### Legend
- Show: <legendSettings.enabled>, position <legendSettings.verticalAlignment> <legendSettings.horizontalAlignment>

### Reference lines
- <title>: <type>, <orientation>, based on <value>, line <color> <lineStyle> width <lineWidth>, label "<labelText>" color <textColor> size <textSize>

### Number formatting
- Decimals: values <numberFormatting.noOfDecimal>, percentages <numberFormatting.noOfDecimalPercent>
- Separators: thousands "<numberFormatting.thousandSeparator>", decimal "<numberFormatting.decimalSeparator>"
- Positive format: "<numberFormatting.positiveValueFormat>"
- Negative format: "<numberFormatting.negativeValueFormat>"
- IBCS: <numberFormatting.ibcsformat>
- Scaling: <numberFormatting.scalingFactor>
- Show scaling unit: <numberFormatting.showScalingUnit>, in the <numberFormatting.displayScalingIn>
- Null shown as: <numberFormatting.showNullAs>
- Zero shown as: <numberFormatting.showZeroAs>
- Semantic formatting: <numberFormatting.semanticFormatting>

### Title
- Show: <chartCustomTitle.showTitle>
- Text: <chartCustomTitle.customTitle>

### Sorting
- Sort by: <sorting.sortBy>, <sorting.sortType>

### Interaction
- Highlight across visuals: <commonSettings.synchronizeHighlight>
- Data labels on highlight: <commonSettings.showDataLabelOnHighlight>
- Animation: <commonSettings.enableChartsAnimation>
```

## Rules

1. **Chart type.** Read `template.id` and write it as normal words. `COLUMN_VERTICAL` is "vertical
   column chart". `LINE` is "line chart". `PIE_CHART` is "pie chart".

2. **Fields.** Read `meta` first. `axis` is Category. `values` is Value. If there is no `meta`, read
   `metadata` or `csvOptions`. Write one line for each field.

3. **Charts without axes.** For a pie, donut, gauge, card, or treemap chart, delete the X axis,
   Y axis, and Reference lines sections. Do not write about reference lines in the summary.

4. **Colors.** Read `appearance.charts.measuresStyle`. Write one line for each value field. Write the
   field label, not `AC`.

5. **Reference lines.** Read `analytics.referenceLine`. Write one line for each item with
   `enabled: true`. If `type` is `average`, do not write `constValue`, because Plan calculates it.

6. **Other parts.** If the configuration has an enabled trend line, error bar, reference band, second
   Y axis, small-multiple setting, filter, or conditional formatting rule, add a section for it at the
   end with the same style.
