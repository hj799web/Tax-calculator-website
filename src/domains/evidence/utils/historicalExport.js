import { displayUnit } from './historicalMeasures.js';
import { fiscalYearLabel } from '../catalog/seriesCatalog.js';

function csvEscape(value) {
  const text = value === null || value === undefined ? '' : String(value);
  if (/[",\n]/.test(text)) return `"${text.replace(/"/g, '""')}"`;
  return text;
}

export function buildSeriesCsv({
  seriesId,
  seriesLabel,
  mode,
  rows,
  sources,
  methodology,
}) {
  const metadata = [
    ['dataset', 'Fiscal Insights historical Evidence Explorer'],
    ['series_id', seriesId],
    ['series_label', seriesLabel],
    ['measurement_mode', mode],
    ['units', displayUnit(mode)],
    ['source_institution', sources.institution],
    ['source_tables', sources.tables],
    ['source_url', sources.url],
    ['source_vintage', sources.vintage],
    ['value_origin', sources.valueOrigin],
    ['methodology', methodology],
    ['missing_value_policy', 'Blank cells are unavailable observations. They are not zeros.'],
    ['review_status', 'Arithmetic reconciliation passed; independent source review pending.'],
  ];

  const lines = [
    ...metadata.map(([key, value]) => `# ${key}: ${value}`),
    ['fiscal_year_end', 'fiscal_year', 'value', 'nominal_cad_millions', 'published_pct_gdp', 'observation_status'].join(','),
    ...rows.map(row => [
      row.fiscalYearEnd,
      fiscalYearLabel(row.fiscalYearEnd),
      row.value === null ? '' : row.value,
      row.nominalMillions === null ? '' : row.nominalMillions,
      row.publishedPctGdp === null ? '' : row.publishedPctGdp,
      row.value === null ? 'unavailable' : 'reported',
    ].map(csvEscape).join(',')),
  ];
  return `${lines.join('\n')}\n`;
}
