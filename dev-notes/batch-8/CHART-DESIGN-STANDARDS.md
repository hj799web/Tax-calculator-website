# Fiscal Insights chart design standards (D1)

These standards apply to live chart presentation. D1.2C restyles production chart colours, labels, legends, gridlines, and series patterns. Dataset values, signs, scales, and missing-value handling stay unchanged.

## Purpose

Charts must read as public-finance evidence: quiet, labelled, and sourced. Visual simplification must never change a financial value.

## Colour

Use the institutional palette first:

| Role | Token | Value |
|---|---|---|
| Primary series / actuals | `--fi-chart-1` / midnight | `#102331` |
| Secondary series | `--fi-chart-2` / slate | `#64717C` |
| Accent / comparison | `--fi-chart-3` / bronze | `#927545` |
| Complementary 1 | `--fi-chart-4` | `#48695F` |
| Complementary 2 | `--fi-chart-5` | `#765D75` |
| Complementary 3 | `--fi-chart-6` | `#8A5A44` |

Do not introduce saturated rainbow palettes, gradients, or decorative fills.

## Series types

Distinguish series with more than colour:

- **Actuals:** solid midnight stroke or fill, labelled “Actual” / “Réel”
- **Projections:** bronze, dashed stroke or outlined marker, labelled “Projection”
- **Simulations:** complementary green, labelled “Simulation” / “Scénario”
- **Unavailable:** omitted from the plot and marked “Unavailable” / “Indisponible” in the table or note. Never plotted as zero.

Zero remains a valid observation and must be drawn and labelled as zero.

## Required chart furniture

Every chart needs:

- A title that names the measure
- Visible units, including CAD, CAD billions, percent of GDP, or persons
- A consistent scale; do not truncate axes to exaggerate change unless the truncation is disclosed
- An accessible legend that repeats the series names in text
- Direct labels or a data table when colour would otherwise carry the meaning
- A source caption with institution, vintage, and status
- An accessible name on the canvas or SVG

## Chart families

- **Tax breakdowns:** composition of a personal estimate; keep calculator outputs unchanged
- **Revenue composition:** federal revenue categories in CAD billions
- **Expenditure composition:** program and transfer categories; do not invent shares
- **Historical fiscal trends:** actuals only, with vintage notes
- **Budgetary balances:** surplus = revenue − spending; deficit = spending − revenue; show the sign
- **Budget projections:** published forecasts kept visually separate from user simulations
- **Electoral costing comparisons:** only sourced platform figures; no inferred totals
- **Research visualizations:** missing, suppressed, and in-review states stay visible

## Tables as equals

Wide financial tables may scroll horizontally inside a labelled region. They must keep headers, units, and signs. Tables are the accessible equivalent of charts, not an afterthought.

## Illustrative showcase data

The D1 showcase uses clearly labelled placeholder figures. Those figures are not official statistics and must not be copied into production pages.
