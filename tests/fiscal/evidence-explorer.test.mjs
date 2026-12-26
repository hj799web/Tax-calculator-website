import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import {
  EXPENSE_COMPOSITION_IDS,
  FISCAL_YEAR_ENDS,
  REVENUE_COMPOSITION_IDS,
  SERIES,
  SERIES_BY_ID,
  breaksForSeries,
} from '../../src/domains/evidence/catalog/seriesCatalog.js';
import { buildHistoricalIndex, correspondingTotal } from '../../src/domains/evidence/utils/buildHistoricalIndex.js';
import { measureValue, measurementAvailable, normalizeAmount } from '../../src/domains/evidence/utils/historicalMeasures.js';
import { comparePeriods, isValidComparisonPeriod } from '../../src/domains/evidence/utils/historicalComparisons.js';
import { buildSeriesCsv } from '../../src/domains/evidence/utils/historicalExport.js';
import { sourceForSeries } from '../../src/domains/evidence/catalog/sourceCatalog.js';
import { aprilMarchAverageCpi, assertSeparatePopulationSeries, buildMacroArchitecture } from '../../src/domains/evidence/utils/macroArchitecture.js';
import { FEATURES } from '../../src/features.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const load = name => JSON.parse(readFileSync(join(root, 'src/domains/evidence/data', name), 'utf8'));
const history = load('federal-history-1984-2026.json');
const categories = load('federal-category-history-1984-2026.json');
const transfers = load('federal-transfer-history-1984-2026.json');
const indicators = load('historical-economic-indicators-1984-2026.json');
const octoberPopulation = load('october-population-1984-2026.json');
const index = buildHistoricalIndex({ history, categories, transfers, indicators });
const macro = buildMacroArchitecture({ indicators, octoberPopulationResearch: octoberPopulation });

function observation(seriesId, year, mode) {
  const record = index.byYear.get(year);
  const series = SERIES_BY_ID[seriesId];
  const values = record.values[seriesId];
  return measureValue({
    mode,
    nominalMillions: values.nominalMillions,
    publishedPctGdp: values.publishedPctGdp,
    correspondingTotalMillions: correspondingTotal(record, series),
    cpi: record.calendarAnnualCpi,
    population: record.july1Population,
  });
}

assert.equal(FEATURES.EVIDENCE_EXPLORER, false);
assert.equal(FEATURES.EVIDENCE_INFLATION, false);
assert.equal(FEATURES.EVIDENCE_POPULATION, false);

assert.equal(FISCAL_YEAR_ENDS.length, 43);
assert.equal(FISCAL_YEAR_ENDS[0], 1984);
assert.equal(FISCAL_YEAR_ENDS.at(-1), 2026);
assert.equal(index.years.length, 43);

for (const year of FISCAL_YEAR_ENDS) {
  const record = index.byYear.get(year);
  assert.equal(record.fiscalYearEnd, year);
  assert.equal(record.values['headline.revenue'].nominalMillions, record.totalRevenue);
  assert.equal(
    record.values['headline.revenue'].nominalMillions - record.values['headline.expenditure'].nominalMillions,
    record.values['headline.signedBalance'].nominalMillions,
  );
}

assert.equal(observation('headline.revenue', 1984, 'nominal'), 65261);
assert.equal(observation('headline.expenditure', 2026, 'nominal'), 565728);
assert.equal(observation('headline.signedBalance', 2021, 'nominal'), -327729);
assert.equal(observation('headline.closingAccumulatedDeficit', 1984, 'nominal'), 157252);
assert.equal(observation('revenue.gst', 1984, 'nominal'), null);
assert.equal(observation('revenue.gst', 1991, 'nominal'), 3110);
assert.equal(observation('revenue.historicalSalesTax', 1991, 'nominal'), 10053);
assert.equal(observation('revenue.historicalSalesTax', 1992, 'nominal'), null);
assert.equal(observation('expense.netActuarialLosses', 2008, 'nominal'), null);
assert.equal(observation('expense.netActuarialLosses', 2009, 'nominal') !== null, true);
assert.equal(observation('transfer.persons.heatingRelief', 2001, 'nominal'), 1459);
assert.equal(observation('transfer.persons.covidWorkerSupport', 2023, 'nominal'), -3544);
assert.equal(observation('transfer.governments.quebecAbatement', 1996, 'nominal'), -417);
assert.equal(observation('revenue.pollutionPricingProceeds', 2026, 'nominal'), -6);
assert.equal(observation('headline.signedBalance', 2015, 'pctGdp'), 0);
assert.equal(history.years.find(row => row.fiscalYearEnd === 2015).signedBalance, -550);

const revenueLeaves = REVENUE_COMPOSITION_IDS.map(id => observation(id, 2026, 'nominal'));
assert.equal(revenueLeaves.reduce((sum, value) => sum + (value ?? 0), 0), 526412);
const expenseLeaves = EXPENSE_COMPOSITION_IDS.map(id => observation(id, 2026, 'nominal'));
assert.equal(expenseLeaves.reduce((sum, value) => sum + (value ?? 0), 0), 565728);
assert.equal(
  observation('transfer.persons.oldAgeSecurity', 2026, 'nominal')
    + observation('transfer.persons.familyAllowanceChildrensBenefits', 2026, 'nominal')
    + observation('transfer.persons.employmentInsuranceAndSupport', 2026, 'nominal')
    + (observation('transfer.persons.covidWorkerSupport', 2026, 'nominal') ?? 0)
    + (observation('transfer.persons.heatingRelief', 2026, 'nominal') ?? 0),
  observation('expense.majorTransfersToPersons', 2026, 'nominal'),
);

assert.equal(observation('headline.revenue', 1984, 'pctGdp'), 15.5);
assert.equal(observation('headline.expenditure', 2026, 'pctGdp'), 17.4);
assert.equal(observation('revenue.personalIncomeTax', 2026, 'pctGdp'), 7.6);
assert.equal(observation('transfer.persons.oldAgeSecurity', 2026, 'pctGdp'), null);
assert.equal(observation('revenue.gst', 2026, 'pctGdp'), null);
assert.equal(indicators.years.every(row => row.fiscalNominalGdpMillions === null), true);

assert.equal(observation('headline.revenue', 2026, 'shareOfTotal'), 100);
assert.equal(observation('headline.signedBalance', 2026, 'shareOfTotal'), null);
assert.equal(observation('headline.closingAccumulatedDeficit', 2026, 'shareOfTotal'), null);
assert.ok(Math.abs(observation('expense.publicDebtCharges', 1984, 'shareOfTotal') - (20430 / 97624 * 100)) < 1e-12);

const proxyExpense = observation('headline.expenditure', 1984, 'constant2025');
assert.ok(Math.abs(proxyExpense - 275901.2185886403) < 1e-8);
const proxyPerResident = observation('headline.expenditure', 1984, 'constant2025PerResident');
assert.ok(Math.abs(proxyPerResident - 10876.618829675474) < 1e-8);
assert.equal(observation('revenue.gst', 1984, 'constant2025'), null);
assert.equal(observation('revenue.gst', 1984, 'nominalPerResident'), null);

const zeroShare = normalizeAmount(10, 100, 1000, 0);
assert.equal(zeroShare.shareOfTotalPercent, null);
assert.equal(measureValue({
  mode: 'shareOfTotal',
  nominalMillions: 10,
  publishedPctGdp: null,
  correspondingTotalMillions: 0,
  cpi: 100,
  population: 1000,
}), null);
assert.throws(() => normalizeAmount(10, 0, 1000, 100), /Invalid CPI/);

const moneyChange = comparePeriods({
  startYear: 1984,
  endYear: 2026,
  startValue: 65261,
  endValue: 526412,
  mode: 'nominal',
  kind: 'flow',
});
assert.equal(moneyChange.absoluteChange, 461151);
assert.ok(moneyChange.percentChange > 0);

const signChange = comparePeriods({
  startYear: 1997,
  endYear: 1998,
  startValue: -8719,
  endValue: 2992,
  mode: 'nominal',
  kind: 'flow',
});
assert.equal(signChange.percentChange, null);

const zeroStart = comparePeriods({
  startYear: 2014,
  endYear: 2015,
  startValue: 0,
  endValue: -550,
  mode: 'nominal',
  kind: 'flow',
});
assert.equal(zeroStart.percentChange, null);

const gdpChange = comparePeriods({
  startYear: 1984,
  endYear: 2026,
  startValue: 15.5,
  endValue: 16.2,
  mode: 'pctGdp',
  kind: 'flow',
});
assert.ok(Math.abs(gdpChange.percentagePointChange - 0.7) < 1e-12);
assert.equal(gdpChange.percentChange, null);

assert.equal(isValidComparisonPeriod(2026, 1984, FISCAL_YEAR_ENDS), false);
assert.equal(isValidComparisonPeriod(1984, 1984, FISCAL_YEAR_ENDS), false);
assert.equal(comparePeriods({
  startYear: 2026,
  endYear: 1984,
  startValue: 1,
  endValue: 2,
  mode: 'nominal',
  kind: 'flow',
}).valid, false);

assert.ok(breaksForSeries('revenue.gst', 1984, 2026).some(item => item.id === 'gst'));
assert.ok(breaksForSeries('transfer.governments.healthAndSocialTransfers', 1984, 2026).some(item => item.id === 'chst'));
assert.ok(breaksForSeries('transfer.governments.healthAndSocialTransfers', 1984, 2026).some(item => item.id === 'chtCst'));
assert.ok(breaksForSeries('expense.netActuarialLosses', 1984, 2026).some(item => item.id === 'actuarial'));
assert.ok(breaksForSeries('transfer.persons.covidWorkerSupport', 1984, 2026).some(item => item.id === 'pandemic'));

const csv = buildSeriesCsv({
  seriesId: 'revenue.gst',
  seriesLabel: 'Goods and services tax',
  mode: 'nominal',
  rows: FISCAL_YEAR_ENDS.map(year => ({
    fiscalYearEnd: year,
    value: observation('revenue.gst', year, 'nominal'),
    nominalMillions: observation('revenue.gst', year, 'nominal'),
    publishedPctGdp: observation('revenue.gst', year, 'pctGdp'),
  })),
  sources: {
    institution: 'Finance Canada',
    tables: '6',
    url: 'https://www.canada.ca/en/department-finance/services/publications/fiscal-reference-tables/2026/part-2.html#tbl6',
    vintage: '2026-11-06',
    valueOrigin: 'Published official figures',
  },
  methodology: 'Blank cells are unavailable observations.',
});
assert.match(csv, /source_vintage: 2026-11-06/);
assert.match(csv, /units: CAD millions, nominal/);
assert.match(csv, /1984,1983–84,,,/);
assert.match(csv, /unavailable/);
assert.equal(csv.includes('1984,1983–84,0,'), false);
assert.match(csv, /source_institution: Finance Canada/);
assert.match(csv, /source_publication: Finance Canada Fiscal Reference Tables/);
assert.match(csv, /source_tables: 6/);
assert.match(csv, /source_url: https:\/\/www.canada.ca\/en\/department-finance\/services\/publications\/fiscal-reference-tables\/2026\/part-2.html#tbl6/);
assert.match(csv, /value_origin: published/);
assert.match(csv, /verification_status: arithmetic-reconciliation-passed; independent-source-review-pending/);
assert.match(csv, /series_kind/);
assert.match(csv, /methodology: Blank cells are unavailable observations./);

assert.equal(measurementAvailable(SERIES_BY_ID['headline.signedBalance'], 'shareOfTotal'), false);
assert.equal(measurementAvailable(SERIES_BY_ID['headline.closingAccumulatedDeficit'], 'shareOfTotal'), false);
assert.equal(measurementAvailable(SERIES_BY_ID['revenue.gst'], 'pctGdp'), false);
assert.equal(observation('headline.signedBalance', 2026, 'shareOfTotal'), null);
assert.equal(observation('headline.closingAccumulatedDeficit', 2026, 'pctGdp') !== null, true);
assert.equal(SERIES_BY_ID['headline.closingAccumulatedDeficit'].kind, 'stock');
assert.equal(SERIES_BY_ID['headline.signedBalance'].kind, 'flow');
assert.equal(SERIES_BY_ID['headline.publicDebtCharges'].kind, 'flow');

const gstSource = sourceForSeries('revenue.gst', 'nominal');
assert.equal(gstSource.institution, 'Finance Canada');
assert.equal(gstSource.publication, 'Finance Canada Fiscal Reference Tables');
assert.deepEqual(gstSource.tables, [6]);
assert.equal(gstSource.valueOrigin, 'published');
assert.equal(gstSource.vintage, '2026-11-06');
assert.match(gstSource.url, /part-2\.html#tbl6/);
assert.match(gstSource.methodology, /not historically equivalent to the former federal sales tax/);
assert.deepEqual(sourceForSeries('headline.revenue', 'nominal').tables, [1]);
assert.deepEqual(sourceForSeries('headline.closingAccumulatedDeficit', 'nominal').tables, [1]);
assert.deepEqual(sourceForSeries('headline.publicDebtCharges', 'nominal').tables, [1]);
assert.deepEqual(sourceForSeries('revenue.personalIncomeTax', 'nominal').tables, [3]);
assert.deepEqual(sourceForSeries('expense.totalProgramExpenses', 'nominal').tables, [7]);
assert.deepEqual(sourceForSeries('transfer.persons.oldAgeSecurity', 'nominal').tables, [10]);
assert.deepEqual(sourceForSeries('transfer.governments.quebecAbatement', 'nominal').tables, [11]);
const derivedExpense = sourceForSeries('headline.expenditure', 'nominal');
assert.equal(derivedExpense.valueOrigin, 'derived');
assert.deepEqual(derivedExpense.tables, [1, 7]);
assert.equal(derivedExpense.urls.length, 2);
assert.match(derivedExpense.urls[0], /part-1\.html#tbl1/);
assert.match(derivedExpense.urls[1], /part-2\.html#tbl7/);
const proxySource = sourceForSeries('headline.revenue', 'constant2025');
assert.equal(proxySource.valueOrigin, 'derived');
assert.equal(proxySource.statcanTables[0].table, '18-10-0005-01');
assert.match(proxySource.statcanTables[0].url, /pid=1810000501/);
const populationSource = sourceForSeries('headline.revenue', 'nominalPerResident');
assert.equal(populationSource.statcanTables[0].table, '17-10-0005-01');
assert.match(populationSource.statcanTables[0].url, /pid=1710000501/);
assert.equal(sourceForSeries('headline.revenue', 'pctGdp').valueOrigin, 'published');
assert.deepEqual(sourceForSeries('headline.revenue', 'pctGdp').tables, [2]);
assert.deepEqual(sourceForSeries('revenue.personalIncomeTax', 'pctGdp').tables, [4]);
assert.deepEqual(sourceForSeries('expense.totalExpense', 'pctGdp').tables, [8]);
assert.equal(sourceForSeries('revenue.gst', 'pctGdp').valueOrigin, 'unavailable');
assert.deepEqual(sourceForSeries('revenue.gst', 'pctGdp').tables, [6]);
assert.match(sourceForSeries('revenue.gst', 'pctGdp').methodology, /No published GDP ratio/);
assert.equal(sourceForSeries('headline.signedBalance', 'shareOfTotal').valueOrigin, 'unavailable');
assert.equal(sourceForSeries('revenue.gst', 'shareOfTotal').valueOrigin, 'derived');
assert.deepEqual(sourceForSeries('revenue.gst', 'shareOfTotal').tables, [6, 3]);
assert.equal(SERIES.every(item => sourceForSeries(item.id, 'nominal') !== null), true);
assert.equal(SERIES.every(item => sourceForSeries(item.id, 'nominal').urls.every(url => (
  url.startsWith('https://www.canada.ca/en/department-finance/services/publications/fiscal-reference-tables/2026/part-')
))), true);

const proxyCsv = buildSeriesCsv({
  seriesId: 'headline.revenue',
  seriesLabel: 'Total revenue',
  mode: 'constant2025',
  rows: [{
    fiscalYearEnd: 2026,
    value: observation('headline.revenue', 2026, 'constant2025'),
    nominalMillions: observation('headline.revenue', 2026, 'nominal'),
    publishedPctGdp: observation('headline.revenue', 2026, 'pctGdp'),
  }],
  kind: 'flow',
});
assert.match(proxyCsv, /statcan_tables: 18-10-0005-01 \(calendar-year CPI proxy\) https:\/\/www150.statcan.gc.ca\/t1\/tbl1\/en\/tv.action\?pid=1810000501/);
assert.match(proxyCsv, /statcan_urls: https:\/\/www150.statcan.gc.ca\/t1\/tbl1\/en\/tv.action\?pid=1810000501/);
assert.match(proxyCsv, /value_origin: derived/);

assert.equal(octoberPopulation.years.length, 43);
assert.equal(octoberPopulation.years.every(row => Number.isSafeInteger(row.population)), true);
assert.match(octoberPopulation.status, /research-only/);
assert.equal(indicators.years.filter(row => row.october1Population !== null).length, 14);
assert.equal(macro.years.length, 43);
assert.equal(assertSeparatePopulationSeries(macro), true);
assert.equal(macro.displayedPopulationMeasure, 'july1Population');
assert.equal(macro.displayedInflationMeasure, 'calendarAnnualCpi');
assert.equal(macro.byYear.get(1984).july1Population, 25366451);
assert.equal(macro.byYear.get(1984).october1PopulationResearch, 25434150);
assert.notEqual(macro.byYear.get(1984).july1Population, macro.byYear.get(1984).october1PopulationResearch);
assert.equal(macro.byYear.get(1984).october1PopulationPublished, null);
assert.equal(macro.byYear.get(1984).aprilMarchAverageCpi, null);
assert.equal(macro.byYear.get(2023).aprilMarchAverageCpi !== null, true);
assert.equal(aprilMarchAverageCpi(indicators.monthlyCpi, 1984), null);
assert.equal(macro.years.every(row => row.fiscalNominalGdpMillions === null), true);
assert.equal(macro.years.every(row => row.fiscalRealGdpMillions === null), true);
assert.equal(macro.years.every(row => row.unemploymentRate === null), true);
assert.equal(observation('headline.expenditure', 1984, 'nominalPerResident') !== null, true);

const signedBalanceChange = comparePeriods({
  startYear: 2014,
  endYear: 2015,
  startValue: 1900,
  endValue: -550,
  mode: 'nominal',
  kind: 'flow',
});
assert.equal(signedBalanceChange.percentChange, null);
assert.equal(signedBalanceChange.reason, 'signed-or-zero-observation');
assert.equal(signedBalanceChange.absoluteChange, -2450);

const stockChange = comparePeriods({
  startYear: 1984,
  endYear: 2026,
  startValue: 157252,
  endValue: observation('headline.closingAccumulatedDeficit', 2026, 'nominal'),
  mode: 'nominal',
  kind: 'stock',
});
assert.equal(stockChange.stockOrFlow, 'stock');
assert.ok(stockChange.absoluteChange > 0);

assert.equal(breaksForSeries('revenue.historicalSalesTax', 1984, 2026).every(item => item.impliesEquivalence === false), true);
assert.equal(breaksForSeries('transfer.governments.canadaAssistancePlan', 1984, 2026).some(item => item.id === 'chst'), true);
assert.equal(breaksForSeries('revenue.pollutionPricingProceeds', 1984, 2026).some(item => item.id === 'signedAdjustments'), true);

const parentIds = SERIES.filter(item => item.children.length).map(item => item.id);
assert.ok(parentIds.includes('revenue.totalTaxRevenue'));
assert.equal(REVENUE_COMPOSITION_IDS.includes('revenue.totalTaxRevenue'), false);
assert.equal(EXPENSE_COMPOSITION_IDS.includes('expense.totalProgramExpenses'), false);

const en = JSON.parse(readFileSync(join(root, 'src/i18n/en.json'), 'utf8'));
const fr = JSON.parse(readFileSync(join(root, 'src/i18n/fr.json'), 'utf8'));
for (const item of SERIES) {
  const read = (messages) => item.id.split('.').reduce((acc, key) => acc?.[key], messages.evidence.series);
  assert.equal(typeof read(en), 'string');
  assert.equal(typeof read(fr), 'string');
}
assert.equal(en.home.nav.evidence, 'Evidence Explorer');
assert.equal(fr.home.nav.evidence, 'Explorateur historique');
assert.equal(typeof en.evidence.sources.populationSeparation, 'string');
assert.equal(typeof fr.evidence.sources.populationSeparation, 'string');
assert.equal(typeof en.evidence.compare.signedNote, 'string');
assert.equal(typeof fr.evidence.compare.signedNote, 'string');
assert.equal(typeof en.evidence.sources.origin.derived, 'string');
assert.equal(typeof fr.evidence.sources.origin.derived, 'string');
assert.equal(en.evidence.sources.origin.unavailable, 'Unavailable observation');
assert.equal(fr.evidence.sources.origin.unavailable, 'Observation non disponible');
assert.equal(typeof en.evidence.sources.frtIndex, 'string');
assert.equal(typeof fr.evidence.sources.frtIndex, 'string');
assert.equal(typeof en.evidence.sources.publication, 'string');
assert.equal(typeof fr.evidence.sources.publication, 'string');
for (const item of SERIES) {
  const read = (messages) => item.id.split('.').reduce((acc, key) => acc?.[key], messages.evidence.sources.seriesMethodology);
  assert.equal(typeof read(en), 'string');
  assert.equal(typeof read(fr), 'string');
}
assert.match(fr.evidence.sources.seriesMethodology.revenue.gst, /TPS/);
assert.match(en.evidence.sources.modeMethodology.pctGdpUnavailable, /No published GDP ratio/);
assert.match(en.evidence.breaks.gst, /not historically equivalent/);
assert.match(fr.evidence.breaks.gst, /pas historiquement équivalentes/);
assert.match(en.evidence.breaks.chtCst, /not equivalent/);
assert.match(en.evidence.breaks.actuarial, /not a continuation/);
assert.match(en.evidence.breaks.pandemic, /not equivalent/);

console.log('Evidence explorer unit checks passed');
