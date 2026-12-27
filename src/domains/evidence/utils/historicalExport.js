import { displayUnit } from './historicalMeasures.js';
import { fiscalYearLabel } from '../catalog/seriesCatalog.js';
import { csvSourceFields } from '../catalog/sourceCatalog.js';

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
  kind,
}) {
  const seriesSources = csvSourceFields(seriesId, mode);
  const metadata = [
    ['dataset', 'Fiscal Insights historical Evidence Explorer'],
    ['series_id', seriesId],
    ['series_label', seriesLabel],
    ['series_kind', kind || ''],
    ['measurement_mode', mode],
    ['units', displayUnit(mode)],
    ['source_institution', seriesSources.institution || sources?.institution],
    ['source_publication', seriesSources.publication || sources?.publication],
    ['source_tables', seriesSources.tables || sources?.tables],
    ['source_url', seriesSources.url || sources?.url],
    ['source_vintage', sources?.vintage || seriesSources.vintage],
    ['statcan_tables', seriesSources.statcanTables],
    ['statcan_urls', seriesSources.statcanUrls],
    ['value_origin', seriesSources.valueOrigin || sources?.valueOrigin],
    ['verification_status', seriesSources.verificationStatus],
    ['methodology', methodology || seriesSources.methodology],
    ['missing_value_policy', 'Blank cells are unavailable observations. They are not zeros.'],
    ['review_status', seriesSources.verificationStatus || 'Arithmetic reconciliation passed; independent source review pending.'],
  ];

  const lines = [
    ...metadata.map(([key, value]) => `# ${key}: ${value}`),
    ['fiscal_year_end', 'fiscal_year', 'value', 'nominal_cad_millions', 'published_pct_gdp', 'observation_status', 'series_kind'].join(','),
    ...rows.map(row => [
      row.fiscalYearEnd,
      fiscalYearLabel(row.fiscalYearEnd),
      row.value === null ? '' : row.value,
      row.nominalMillions === null ? '' : row.nominalMillions,
      row.publishedPctGdp === null ? '' : row.publishedPctGdp,
      row.value === null ? 'unavailable' : 'reported',
      kind || row.kind || '',
    ].map(csvEscape).join(',')),
  ];
  return `${lines.join('\n')}\n`;
}
