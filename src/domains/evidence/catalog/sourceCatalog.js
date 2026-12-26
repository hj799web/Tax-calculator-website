import { SERIES_BY_ID } from './seriesCatalog.js';

const PART1 = 'https://www.canada.ca/en/department-finance/services/publications/fiscal-reference-tables/2026/part-1.html';
const PART2 = 'https://www.canada.ca/en/department-finance/services/publications/fiscal-reference-tables/2026/part-2.html';
const VINTAGE = '2026-11-06';
const VERIFICATION = 'arithmetic-reconciliation-passed; independent-source-review-pending';
const INSTITUTION = 'Finance Canada';
const PUBLICATION = 'Finance Canada Fiscal Reference Tables';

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

function source(partial) {
  return Object.freeze({
    institution: INSTITUTION,
    publication: PUBLICATION,
    vintage: VINTAGE,
    verificationStatus: VERIFICATION,
    statcanTables: [],
    ...partial,
  });
}

const SERIES_SOURCES = Object.freeze({
  'headline.revenue': source({
    tables: [1],
    url: PART1,
    valueOrigin: 'published',
    methodology: 'Published federal budgetary revenue.',
  }),
  'headline.expenditure': source({
    tables: [1, 2],
    url: PART1,
    valueOrigin: 'derived',
    methodology: 'Derived as published revenue minus the published signed budgetary balance, then reconciled to reported program expenses, public debt charges and separately reported actuarial losses where available.',
  }),
  'headline.signedBalance': source({
    tables: [1],
    url: PART1,
    valueOrigin: 'published',
    methodology: 'Published signed budgetary balance. A surplus is positive and a deficit is negative.',
  }),
  'headline.closingAccumulatedDeficit': source({
    tables: [2],
    url: PART1,
    valueOrigin: 'published',
    methodology: 'Published closing accumulated deficit, a stock at March 31. Accounting revisions mean the stock cannot always be reconstructed from past annual balances.',
  }),
  'headline.publicDebtCharges': source({
    tables: [2],
    url: PART1,
    valueOrigin: 'published',
    methodology: 'Published public debt charges, an annual flow distinct from the accumulated-deficit stock.',
  }),
  'revenue.totalRevenue': source({ tables: [3], url: PART1, valueOrigin: 'published', methodology: 'Published total budgetary revenue.' }),
  'revenue.totalTaxRevenue': source({ tables: [3], url: PART1, valueOrigin: 'published', methodology: 'Published total tax revenue.' }),
  'revenue.personalIncomeTax': source({ tables: [3], url: PART1, valueOrigin: 'published', methodology: 'Published personal income tax revenue.' }),
  'revenue.corporateIncomeTax': source({ tables: [3], url: PART1, valueOrigin: 'published', methodology: 'Published corporate income tax revenue.' }),
  'revenue.nonResidentIncomeTax': source({ tables: [3], url: PART1, valueOrigin: 'published', methodology: 'Published non-resident income tax revenue.' }),
  'revenue.otherTaxesAndDuties': source({ tables: [3], url: PART1, valueOrigin: 'published', methodology: 'Published other taxes and duties, including GST and the former federal sales tax as distinct lines.' }),
  'revenue.gst': source({ tables: [3], url: PART1, valueOrigin: 'published', methodology: 'Published goods and services tax. Blank cells before the GST was reported are unavailable, not zero. The GST is not historically equivalent to the former federal sales tax.' }),
  'revenue.historicalSalesTax': source({ tables: [3], url: PART1, valueOrigin: 'published', methodology: 'Published former federal sales tax. This series is not equivalent to the GST.' }),
  'revenue.customsDuties': source({ tables: [3], url: PART1, valueOrigin: 'published', methodology: 'Published customs import duties.' }),
  'revenue.energyTaxes': source({ tables: [3], url: PART1, valueOrigin: 'published', methodology: 'Published energy taxes.' }),
  'revenue.otherExciseTaxes': source({ tables: [3], url: PART1, valueOrigin: 'published', methodology: 'Published other excise taxes and duties.' }),
  'revenue.eiPremiums': source({ tables: [3], url: PART1, valueOrigin: 'published', methodology: 'Published employment insurance premium revenue.' }),
  'revenue.pollutionPricingProceeds': source({ tables: [3], url: PART1, valueOrigin: 'published', methodology: 'Published pollution pricing proceeds, including signed amounts where reported.' }),
  'revenue.otherRevenue': source({ tables: [3], url: PART1, valueOrigin: 'published', methodology: 'Published other revenue.' }),
  'expense.totalExpense': source({
    tables: [1, 2, 6],
    url: PART2,
    valueOrigin: 'derived',
    methodology: 'Derived as published revenue minus the published signed budgetary balance, then reconciled to reported expense totals.',
  }),
  'expense.totalProgramExpenses': source({ tables: [6], url: PART2, valueOrigin: 'published', methodology: 'Published total program expenses.' }),
  'expense.majorTransfersToPersons': source({ tables: [6, 10], url: PART2, valueOrigin: 'published', methodology: 'Published major transfers to persons.' }),
  'expense.majorTransfersToGovernments': source({ tables: [6, 11], url: PART2, valueOrigin: 'published', methodology: 'Published major transfers to other levels of government.' }),
  'expense.pollutionPricingReturned': source({ tables: [6], url: PART2, valueOrigin: 'published', methodology: 'Published pollution pricing proceeds returned.' }),
  'expense.directProgramExpenses': source({ tables: [6, 7], url: PART2, valueOrigin: 'published', methodology: 'Published direct program expenses, including other transfer payments. Net actuarial losses are included here before they were separately reported.' }),
  'expense.netActuarialLosses': source({ tables: [6], url: PART2, valueOrigin: 'published', methodology: 'Published net actuarial losses from 2008-09. Earlier years remain unreported rather than zero.' }),
  'expense.publicDebtCharges': source({ tables: [2, 6], url: PART2, valueOrigin: 'published', methodology: 'Published public debt charges.' }),
  'transfer.persons.oldAgeSecurity': source({ tables: [10], url: PART2, valueOrigin: 'published', methodology: 'Published Old Age Security transfers.' }),
  'transfer.persons.familyAllowanceChildrensBenefits': source({ tables: [10], url: PART2, valueOrigin: 'published', methodology: 'Published family allowance and children\'s benefits. Program definitions changed over the historical span.' }),
  'transfer.persons.employmentInsuranceAndSupport': source({ tables: [10], url: PART2, valueOrigin: 'published', methodology: 'Published employment insurance and support measures.' }),
  'transfer.persons.covidWorkerSupport': source({ tables: [10], url: PART2, valueOrigin: 'published', methodology: 'Published COVID-19 worker support, including signed recoveries. From 2024-25 the amounts are included in other transfers and are no longer reported separately.' }),
  'transfer.persons.heatingRelief': source({ tables: [10], url: PART2, valueOrigin: 'published', methodology: 'Published heating expense relief, separately reported only in 2000-01 and 2001-02 in this window.' }),
  'transfer.governments.healthAndSocialTransfers': source({ tables: [11], url: PART2, valueOrigin: 'published', methodology: 'Published combined health and social transfer column. From April 2004 this includes the Canada Health Transfer and the Canada Social Transfer. The two transfers are not transcribed separately.' }),
  'transfer.governments.fiscalArrangements': source({ tables: [11], url: PART2, valueOrigin: 'published', methodology: 'Published fiscal arrangements. This column is broader than equalization.' }),
  'transfer.governments.insuranceMedicalCare': source({ tables: [11], url: PART2, valueOrigin: 'published', methodology: 'Published insurance and medical care transfers before the Canada Health and Social Transfer. Later residual amounts are transition values, not a continuing equivalent series.' }),
  'transfer.governments.educationSupport': source({ tables: [11], url: PART2, valueOrigin: 'published', methodology: 'Published education support transfers before the Canada Health and Social Transfer. Later residual amounts are transition values, not a continuing equivalent series.' }),
  'transfer.governments.canadaAssistancePlan': source({ tables: [11], url: PART2, valueOrigin: 'published', methodology: 'Published Canada Assistance Plan transfers before the Canada Health and Social Transfer. Later residual amounts are transition values, not a continuing equivalent series.' }),
  'transfer.governments.earlyLearningChildCareTransfers': source({ tables: [11], url: PART2, valueOrigin: 'published', methodology: 'Published early learning and child care transfers.' }),
  'transfer.governments.otherIntergovernmentalTransfers': source({ tables: [11], url: PART2, valueOrigin: 'published', methodology: 'Published other intergovernmental transfers.' }),
  'transfer.governments.quebecAbatement': source({ tables: [11], url: PART2, valueOrigin: 'published', methodology: 'Published Quebec abatement, a signed fiscal adjustment.' }),
});

const GDP_TABLES = Object.freeze({
  revenue: 4,
  expense: 8,
  headline: { revenue: 4, expenditure: 8, signedBalance: 1, closingAccumulatedDeficit: 2 },
});

export function sourceForSeries(seriesId, mode = 'nominal') {
  const base = SERIES_SOURCES[seriesId];
  if (!base) return null;

  const derivedMode = mode === 'shareOfTotal'
    || mode === 'constant2025'
    || mode === 'nominalPerResident'
    || mode === 'constant2025PerResident';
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
  let url = base.url;

  if (mode === 'pctGdp') {
    if (SERIES_BY_ID[seriesId]?.gdpKey) {
      if (seriesId.startsWith('revenue.') || seriesId === 'headline.revenue') {
        tables = [GDP_TABLES.revenue];
        url = PART1;
      } else if (seriesId.startsWith('expense.') || seriesId === 'headline.expenditure' || seriesId === 'headline.publicDebtCharges') {
        tables = [GDP_TABLES.expense];
        url = PART2;
      } else if (seriesId === 'headline.signedBalance') {
        tables = [1];
        url = PART1;
      } else if (seriesId === 'headline.closingAccumulatedDeficit') {
        tables = [2];
        url = PART1;
      }
      methodology = 'Published Finance Canada GDP ratio at source precision. No GDP denominator is reverse-engineered from the rounded ratio.';
      valueOrigin = 'published';
    } else {
      methodology = `${base.methodology} No published GDP ratio is available for this series. No GDP denominator is estimated or reverse-engineered.`;
    }
  } else if (mode === 'shareOfTotal') {
    methodology = `${base.methodology} Share of the corresponding published federal revenue or expenditure total is a Fiscal Insights calculation.`;
  } else if (mode === 'constant2025') {
    methodology = `${base.methodology} Constant 2025 dollars use the calendar-year CPI of the year in which the fiscal year begins. This is a research proxy, not an April-March fiscal-year average.`;
  } else if (mode === 'nominalPerResident') {
    methodology = `${base.methodology} Per-resident amounts use July 1 population of the calendar year in which the fiscal year begins. July population is not spliced with the October midpoint series.`;
  } else if (mode === 'constant2025PerResident') {
    methodology = `${base.methodology} Constant per-resident amounts use the calendar-year CPI proxy and July 1 population. These are research approximations, not fiscal-year measures.`;
  }

  return Object.freeze({
    seriesId,
    mode,
    institution: base.institution,
    publication: base.publication,
    tables,
    url,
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
      methodology: '',
      valueOrigin: '',
      verificationStatus: '',
    };
  }
  return {
    institution: source.institution,
    publication: source.publication,
    tables: source.tables.join(', '),
    url: source.url,
    vintage: source.vintage,
    statcanTables: source.statcanTables.map(item => `${item.table} (${item.measure})`).join('; '),
    methodology: source.methodology,
    valueOrigin: source.valueOrigin,
    verificationStatus: source.verificationStatus,
  };
}

export { SERIES_SOURCES, STATCAN };
