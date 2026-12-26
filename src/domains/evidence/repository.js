import history from './data/federal-history-1984-2026.json';
import categories from './data/federal-category-history-1984-2026.json';
import transfers from './data/federal-transfer-history-1984-2026.json';
import indicators from './data/historical-economic-indicators-1984-2026.json';
import octoberPopulationResearch from './data/october-population-1984-2026.json';
import { SERIES_BY_ID } from './catalog/seriesCatalog.js';
import { sourceForSeries } from './catalog/sourceCatalog.js';
import { buildHistoricalIndex, correspondingTotal } from './utils/buildHistoricalIndex.js';
import { measureValue } from './utils/historicalMeasures.js';
import { buildMacroArchitecture } from './utils/macroArchitecture.js';

const index = buildHistoricalIndex({ history, categories, transfers, indicators });
const macroArchitecture = buildMacroArchitecture({ indicators, octoberPopulationResearch });

export function getHistoricalIndex() {
  return index;
}

export function getMacroArchitecture() {
  return macroArchitecture;
}

export function getOctoberPopulationResearch() {
  return octoberPopulationResearch;
}

export function getSeriesSource(seriesId, mode) {
  return sourceForSeries(seriesId, mode);
}

export function getYearRecord(fiscalYearEnd) {
  return index.byYear.get(fiscalYearEnd) || null;
}

export function getSeriesObservation(seriesId, fiscalYearEnd, mode) {
  const year = getYearRecord(fiscalYearEnd);
  const series = SERIES_BY_ID[seriesId];
  if (!year || !series) return null;
  const observation = year.values[seriesId];
  const value = measureValue({
    mode,
    nominalMillions: observation.nominalMillions,
    publishedPctGdp: observation.publishedPctGdp,
    correspondingTotalMillions: correspondingTotal(year, series),
    cpi: year.calendarAnnualCpi,
    population: year.july1Population,
  });
  return {
    fiscalYearEnd,
    seriesId,
    mode,
    value,
    nominalMillions: observation.nominalMillions,
    publishedPctGdp: observation.publishedPctGdp,
    kind: series.kind,
    calendarProxy: mode === 'constant2025' || mode === 'nominalPerResident' || mode === 'constant2025PerResident',
    source: sourceForSeries(seriesId, mode),
  };
}

export function getSeriesRows(seriesId, mode, startYear, endYear) {
  return index.years
    .filter(year => year.fiscalYearEnd >= startYear && year.fiscalYearEnd <= endYear)
    .map(year => getSeriesObservation(seriesId, year.fiscalYearEnd, mode));
}
