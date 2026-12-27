import { SERIES_BY_ID } from './seriesCatalog.js';

const INDEX = 'https://www.canada.ca/en/department-finance/services/publications/fiscal-reference-tables/2026.html';
const PART1 = 'https://www.canada.ca/en/department-finance/services/publications/fiscal-reference-tables/2026/part-1.html';
const PART2 = 'https://www.canada.ca/en/department-finance/services/publications/fiscal-reference-tables/2026/part-2.html';
const VINTAGE = '2026-11-06';
const VERIFICATION = 'arithmetic-reconciliation-passed; independent-source-review-pending';
const INSTITUTION = 'Finance Canada';
const PUBLICATION = 'Finance Canada Fiscal Reference Tables';

const TABLE_TITLES = Object.freeze({
  1: 'Fiscal transactions (millions of dollars)',
  2: 'Fiscal transactions (per cent of GDP)',
  3: 'Revenues (millions of dollars)',
  4: 'Revenues (per cent of GDP)',
  6: 'Other taxes and duties',
  7: 'Expenses (millions of dollars)',
  8: 'Expenses (per cent of GDP)',
  10: 'Major transfers to persons',
  11: 'Major transfers to provinces, territories and municipalities',
});

const STATCAN = Object.freeze({
  calendarCpi: Object.freeze({
    institution: 'Statistics Canada',
    table: '18-10-0005-01',
    url: 'https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=1810000501',
    measure: 'calendar-year CPI proxy',
  }),
  julyPopulation: Object.freeze({
    institution: 'Statistics Canada',
    table: '17-10-0005-01',
    url: 'https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=1710000501',
    measure: 'July 1 calendar-year population',
  }),
  octoberPopulation: Object.freeze({
    institution: 'Statistics Canada',
    table: '17-10-0009-01',
    url: 'https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=1710000901',
    measure: 'October 1 fiscal-midpoint population, research-only pending direct verification',
  }),
  monthlyCpi: Object.freeze({
    institution: 'Statistics Canada',
    table: '18-10-0004-01',
    url: 'https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=1810000401',
    measure: 'monthly CPI for April-March averages where all twelve months are published',
  }),
});

function tableUrl(table) {
  return table <= 5 ? `${PART1}#tbl${table}` : `${PART2}#tbl${table}`;
}

function unique(values) {
  return [...new Set(values)];
}

function source(partial) {
  const tables = partial.tables || [];
  const urls = unique(tables.map(tableUrl));
  return Object.freeze({
    institution: INSTITUTION,
    publication: PUBLICATION,
    indexUrl: INDEX,
    vintage: VINTAGE,
    verificationStatus: VERIFICATION,
    statcanTables: [],
    ...partial,
    tables,
    urls: partial.urls || urls,
    url: partial.url || urls[0] || INDEX,
  });
}

const SERIES_SOURCES = Object.freeze({
  'headline.revenue': source({
    tables: [1],
    valueOrigin: 'published',
    methodology: 'Published federal budgetary revenue from Table 1.',
  }),
  'headline.expenditure': source({
    tables: [1, 7],
    valueOrigin: 'derived',
    methodology: 'Derived as Table 1 published revenue minus the Table 1 published signed budgetary balance, then reconciled to Table 7 reported expenses.',
  }),
  'headline.signedBalance': source({
    tables: [1],
    valueOrigin: 'published',
    methodology: 'Published signed budgetary balance from Table 1. A surplus is positive and a deficit is negative.',
  }),
  'headline.closingAccumulatedDeficit': source({
    tables: [1],
    valueOrigin: 'published',
    methodology: 'Published closing accumulated deficit from Table 1, a stock at March 31. Accounting revisions mean the stock cannot always be reconstructed from past annual balances.',
  }),
  'headline.publicDebtCharges': source({
    tables: [1],
    valueOrigin: 'published',
    methodology: 'Published public debt charges from Table 1, an annual flow distinct from the accumulated-deficit stock.',
  }),
  'revenue.totalRevenue': source({ tables: [3], valueOrigin: 'published', methodology: 'Published total budgetary revenue from Table 3.' }),
  'revenue.totalTaxRevenue': source({ tables: [3], valueOrigin: 'published', methodology: 'Published total tax revenue from Table 3.' }),
  'revenue.personalIncomeTax': source({ tables: [3], valueOrigin: 'published', methodology: 'Published personal income tax revenue from Table 3.' }),
  'revenue.corporateIncomeTax': source({ tables: [3], valueOrigin: 'published', methodology: 'Published corporate income tax revenue from Table 3.' }),
  'revenue.nonResidentIncomeTax': source({ tables: [3], valueOrigin: 'published', methodology: 'Published non-resident income tax revenue from Table 3.' }),
  'revenue.otherTaxesAndDuties': source({ tables: [3, 6], valueOrigin: 'published', methodology: 'Published other taxes and duties from Table 3, with the Table 6 detail for GST and the former federal sales tax as distinct lines.' }),
  'revenue.gst': source({ tables: [6], valueOrigin: 'published', methodology: 'Published goods and services tax from Table 6. Blank cells before the GST was reported are unavailable, not zero. The GST is not historically equivalent to the former federal sales tax.' }),
  'revenue.historicalSalesTax': source({ tables: [6], valueOrigin: 'published', methodology: 'Published former federal sales tax from Table 6. This series is not equivalent to the GST.' }),
  'revenue.customsDuties': source({ tables: [6], valueOrigin: 'published', methodology: 'Published customs import duties from Table 6.' }),
  'revenue.energyTaxes': source({ tables: [6], valueOrigin: 'published', methodology: 'Published energy taxes from Table 6.' }),
  'revenue.otherExciseTaxes': source({ tables: [6], valueOrigin: 'published', methodology: 'Published other excise taxes and duties from Table 6.' }),
  'revenue.eiPremiums': source({ tables: [3], valueOrigin: 'published', methodology: 'Published employment insurance premium revenue from Table 3.' }),
  'revenue.pollutionPricingProceeds': source({ tables: [3], valueOrigin: 'published', methodology: 'Published pollution pricing proceeds from Table 3, including signed amounts where reported.' }),
  'revenue.otherRevenue': source({ tables: [3], valueOrigin: 'published', methodology: 'Published other revenue from Table 3.' }),
  'expense.totalExpense': source({
    tables: [1, 7],
    valueOrigin: 'derived',
    methodology: 'Derived as Table 1 published revenue minus the Table 1 published signed budgetary balance, then reconciled to Table 7 reported expense totals.',
  }),
  'expense.totalProgramExpenses': source({ tables: [7], valueOrigin: 'published', methodology: 'Published total program expenses from Table 7.' }),
  'expense.majorTransfersToPersons': source({ tables: [7, 10], valueOrigin: 'published', methodology: 'Published major transfers to persons from Table 7, with Table 10 component detail.' }),
  'expense.majorTransfersToGovernments': source({ tables: [7, 11], valueOrigin: 'published', methodology: 'Published major transfers to other levels of government from Table 7, with Table 11 component detail.' }),
  'expense.pollutionPricingReturned': source({ tables: [7], valueOrigin: 'published', methodology: 'Published pollution pricing proceeds returned from Table 7.' }),
  'expense.directProgramExpenses': source({ tables: [7], valueOrigin: 'published', methodology: 'Published direct program expenses from Table 7, including other transfer payments. Net actuarial losses are included here before they were separately reported.' }),
  'expense.netActuarialLosses': source({ tables: [7], valueOrigin: 'published', methodology: 'Published net actuarial losses from Table 7 from 2008-09. Earlier years remain unreported rather than zero.' }),
  'expense.publicDebtCharges': source({ tables: [7], valueOrigin: 'published', methodology: 'Published public debt charges from Table 7.' }),
  'transfer.persons.oldAgeSecurity': source({ tables: [10], valueOrigin: 'published', methodology: 'Published Old Age Security transfers from Table 10.' }),
  'transfer.persons.familyAllowanceChildrensBenefits': source({ tables: [10], valueOrigin: 'published', methodology: 'Published family allowance and children\'s benefits from Table 10. Program definitions changed over the historical span.' }),
  'transfer.persons.employmentInsuranceAndSupport': source({ tables: [10], valueOrigin: 'published', methodology: 'Published employment insurance and support measures from Table 10.' }),
  'transfer.persons.covidWorkerSupport': source({ tables: [10], valueOrigin: 'published', methodology: 'Published COVID-19 worker support from Table 10, including signed recoveries. From 2024-25 the amounts are included in other transfers and are no longer reported separately.' }),
  'transfer.persons.heatingRelief': source({ tables: [10], valueOrigin: 'published', methodology: 'Published heating expense relief from Table 10, separately reported only in 2000-01 and 2001-02 in this window.' }),
  'transfer.governments.healthAndSocialTransfers': source({ tables: [11], valueOrigin: 'published', methodology: 'Published combined health and social transfer column from Table 11. From April 2004 this includes the Canada Health Transfer and the Canada Social Transfer. The two transfers are not transcribed separately.' }),
  'transfer.governments.fiscalArrangements': source({ tables: [11], valueOrigin: 'published', methodology: 'Published fiscal arrangements from Table 11. This column is broader than equalization.' }),
  'transfer.governments.insuranceMedicalCare': source({ tables: [11], valueOrigin: 'published', methodology: 'Published insurance and medical care transfers from Table 11 before the Canada Health and Social Transfer. Later residual amounts are transition values, not a continuing equivalent series.' }),
  'transfer.governments.educationSupport': source({ tables: [11], valueOrigin: 'published', methodology: 'Published education support transfers from Table 11 before the Canada Health and Social Transfer. Later residual amounts are transition values, not a continuing equivalent series.' }),
  'transfer.governments.canadaAssistancePlan': source({ tables: [11], valueOrigin: 'published', methodology: 'Published Canada Assistance Plan transfers from Table 11 before the Canada Health and Social Transfer. Later residual amounts are transition values, not a continuing equivalent series.' }),
  'transfer.governments.earlyLearningChildCareTransfers': source({ tables: [11], valueOrigin: 'published', methodology: 'Published early learning and child care transfers from Table 11.' }),
  'transfer.governments.otherIntergovernmentalTransfers': source({ tables: [11], valueOrigin: 'published', methodology: 'Published other intergovernmental transfers from Table 11.' }),
  'transfer.governments.quebecAbatement': source({ tables: [11], valueOrigin: 'published', methodology: 'Published Quebec abatement from Table 11, a signed fiscal adjustment.' }),
});

function gdpTablesFor(seriesId) {
  if (seriesId.startsWith('headline.')) return [2];
  if (seriesId.startsWith('revenue.')) return [4];
  if (seriesId.startsWith('expense.')) return [8];
  return [];
}

export function sourceForSeries(seriesId, mode = 'nominal') {
  const base = SERIES_SOURCES[seriesId];
  if (!base) return null;

  const series = SERIES_BY_ID[seriesId];
  const derivedMode = mode === 'shareOfTotal'
    || mode === 'constant2025'
    || mode === 'nominalPerResident'
    || mode === 'constant2025PerResident';
  const unavailableGdp = mode === 'pctGdp' && !series?.gdpKey;
  const unavailableShare = mode === 'shareOfTotal' && series?.correspondingTotal == null;
  const statcanTables = [];
  if (mode === 'constant2025' || mode === 'constant2025PerResident') {
    statcanTables.push(STATCAN.calendarCpi);
  }
  if (mode === 'nominalPerResident' || mode === 'constant2025PerResident') {
    statcanTables.push(STATCAN.julyPopulation);
  }

  let tables = [...base.tables];
  let methodology = base.methodology;
  let valueOrigin = derivedMode ? 'derived' : base.valueOrigin;

  if (unavailableGdp) {
    valueOrigin = 'unavailable';
    methodology = `${base.methodology} No published GDP ratio is available for this series. No GDP denominator is estimated or reverse-engineered.`;
  } else if (unavailableShare) {
    valueOrigin = 'unavailable';
    methodology = `${base.methodology} This series is not a share of a revenue or expenditure total. The unavailable share is not a published value.`;
  } else if (mode === 'pctGdp') {
    tables = gdpTablesFor(seriesId);
    methodology = 'Published Finance Canada GDP ratio at source precision. No GDP denominator is reverse-engineered from the rounded ratio.';
    valueOrigin = 'published';
  } else if (mode === 'shareOfTotal') {
    const totalTable = series.correspondingTotal === 'revenue' ? 3 : 7;
    tables = unique([...base.tables, totalTable]);
    methodology = `${base.methodology} Share of the corresponding published federal revenue or expenditure total is a Fiscal Insights calculation.`;
    valueOrigin = 'derived';
  } else if (mode === 'constant2025') {
    methodology = `${base.methodology} Constant 2025 dollars use the calendar-year CPI of the year in which the fiscal year begins. This is a research proxy, not an April-March fiscal-year average.`;
  } else if (mode === 'nominalPerResident') {
    methodology = `${base.methodology} Per-resident amounts use July 1 population of the calendar year in which the fiscal year begins. July population is not spliced with the October midpoint series.`;
  } else if (mode === 'constant2025PerResident') {
    methodology = `${base.methodology} Constant per-resident amounts use the calendar-year CPI proxy and July 1 population. These are research approximations, not fiscal-year measures.`;
  }

  const urls = unique(tables.map(tableUrl));
  return Object.freeze({
    seriesId,
    mode,
    institution: base.institution,
    publication: base.publication,
    indexUrl: INDEX,
    tables,
    tableTitles: tables.map(table => TABLE_TITLES[table]),
    urls,
    url: urls[0],
    vintage: base.vintage,
    statcanTables,
    methodology,
    valueOrigin,
    verificationStatus: base.verificationStatus,
  });
}

export function csvSourceFields(seriesId, mode) {
  const source = sourceForSeries(seriesId, mode);
  if (!source) {
    return {
      institution: '',
      publication: '',
      tables: '',
      url: '',
      vintage: '',
      statcanTables: '',
      statcanUrls: '',
      methodology: '',
      valueOrigin: '',
      verificationStatus: '',
    };
  }
  return {
    institution: source.institution,
    publication: source.publication,
    tables: source.tables.join(', '),
    url: source.urls.join('; '),
    vintage: source.vintage,
    statcanTables: source.statcanTables.map(item => `${item.table} (${item.measure}) ${item.url}`).join('; '),
    statcanUrls: source.statcanTables.map(item => item.url).join('; '),
    methodology: source.methodology,
    valueOrigin: source.valueOrigin,
    verificationStatus: source.verificationStatus,
  };
}

export { SERIES_SOURCES, STATCAN, TABLE_TITLES, INDEX, PART1, PART2 };
