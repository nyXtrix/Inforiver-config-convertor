# Other Visuals

Use this skill for every visual that is not an Inforiver Matrix or an Inforiver Chart: all Power BI
visuals, such as charts, tables, cards, maps, slicers, text boxes, and buttons, and custom visuals from
other companies.

## Template

```text
# Recreate this <visual name> in Plan

<One or two sentences: the visual name, the fields, and any filter or sorting.>

## Fields
- <role>: <label> (<unifiedName>, <kind>)

## Filters and sorting
- Filter: <filter>
- Selected: <filter>
- Sort by: <field>, <direction>

## Settings

### <section>
- <setting>: <value>
```

## Rules

1. **Visual name.** Use `visualName`. In the heading, write it in lower case, but keep names such as
   `KPI` and `Zebra BI Tables`. If it is `Unknown visual`, use the type or name in
   the configuration, such as "sunburst". If there is none, write "visual".

2. **Fields.** In `meta`, each list is one role. Write one line for each field in each list. Use the
   role name from this table. If a role is not in the table, write its own name as normal words.

   | Visual | Role names |
   | --- | --- |
   | Bar charts | `Category` is "Y-axis", `Y` is "X-axis", `Series` is "Legend", `Rows` is "Small multiples" |
   | Column, line, area, ribbon, and combo charts | `Category` is "X-axis", `Y` is "Y-axis", `Y2` is "Second Y-axis", `Series` is "Legend", `Rows` is "Small multiples" |
   | Pie and donut charts | `Category` is "Legend", `Y` is "Values", `Series` is "Details" |
   | Scatter chart | `Category` is "Values", `X` is "X-axis", `Y` is "Y-axis", `Series` is "Legend", `Play` is "Play axis" |
   | Maps | `Category` is "Location", `Y` is "Latitude", `X` is "Longitude", `Series` is "Legend", `Size` is "Bubble size", `Value` is "Color saturation" |
   | Card | `Data` is "Value", `Rows` is "Categories", `TrendVisualCategory` is "Trend axis" |
   | KPI | `Indicator` is "Value", `TrendLine` is "Trend axis", `Goal` is "Target" |
   | Gauge | `Y` is "Value", `MinValue` is "Minimum", `MaxValue` is "Maximum", `TargetValue` is "Target" |
   | Slicers | `Values` is "Field", `Label` is "Highlight label" |
   | Table and matrix | Keep the names `Rows`, `Columns`, and `Values` |
   | Treemap | `Group` is "Category" |
   | Key influencers | `Target` is "Analyze", `ExplainBy` is "Explain by", `Details` is "Expand by" |

   If there is no `meta`, use the field names you find in the configuration.
   If a field has a `formula`, add it at the end: `- <role>: <label> (visual calculation), formula
   <formula>`. If there are no lists, write `- None`.

3. **Filters.** `filters` has the filters of the visual. Write one `- Filter:` line for each. In a
   slicer, `general.filter` is the current selection, so write it as `- Selected:`.

4. **Sorting.** Read `sortDefinition.sort`. Write the field and the direction.

5. **Settings.** Each key in `config` is one section, and each key in `visualContainer` is one section
   too. If there is no `config`, use the keys at the top. For each section, write a new `### <section>` heading and one line for each of its settings.
   Write names as normal words. For example, `categoryAxis` is "Category axis" and `fontColor` is
   "Font color". Use these names for some sections:

   | Key | Section name |
   | --- | --- |
   | `dataPoint` | Colors |
   | `labels` | Data labels |
   | `referenceLine` | Reference lines |
   | `xAxisReferenceLine`, `y1AxisReferenceLine` | X-axis constant line, Y-axis constant line |
   | `trend`, `error` | Trend line, Error bars |
   | `columnFormatting`, `values` | Column formatting, Cell formatting |
   | `visualLink` | Action |
   | `visualHeaderTooltip` | Header tooltip |

   - `show: true` is `- Show: on`. `show: false` is `- Show: off`.
   - If a section is a list, write one line for each item: `- <name>: <setting> <value>, <setting>
     <value>`. The name is the `displayName` of the item, or the field or value in its `selector`. If
     the `selector` is `default`, write only the settings.
   - Do not write a section for `filters`, `sortDefinition`, `general.filter`, or `meta`.
   - Leave out settings that people cannot see: `isDefaultSort`, IDs, versions, migration, logs,
     previews, viewport sizes, and `stateManagement`.

6. **Text box.** Write the text of `general.paragraphs` under `### Text`, one line for each paragraph.
   Join the `value` parts of a paragraph. If a part uses `propertyIdentifier`, write the field from
   `values` in brackets, such as `[Total Cost]`. Then write the font sizes, colors, and links once.

7. **Code.** Some visuals are made with code, such as `jsonSpec`, `script`, or HTML. Write the whole
   code in a code block under its section. Do not shorten it and do not describe it.

8. **Values.** Copy colors, rules, texts, and numbers exactly. For example, copy
   `theme color 3 (-50%)` and `color scale by Sales: min #FFFFFF, max #0000FF`.

## Example

These lines show the style. Do not copy their values.

```text
# Recreate this clustered column chart in Plan

Clustered column chart with Store on the X-axis and Total Cost on the Y-axis, sorted by Total Cost.

## Fields
- X-axis: Store (Shops.Store, Column)
- Y-axis: Total Cost (Orders.Total Cost, Measure)

## Filters and sorting
- Filter: Shops.Country is Norway, Peru
- Sort by: Orders.Total Cost, Descending

## Settings

### Category axis
- Show: on
- Font size: 11

### Colors
- Fill: #112233

### Reference lines
- Lowest cost: show on, value Min(Orders.Total Cost), style dashed

### Legend
- Show: off

### Title
- Text: Cost by store
```
