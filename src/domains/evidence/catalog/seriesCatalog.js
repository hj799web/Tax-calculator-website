export const FIRST_FISCAL_YEAR_END = 1984;
export const LAST_FISCAL_YEAR_END = 2026;
export const FISCAL_YEAR_ENDS = Array.from(
  { length: LAST_FISCAL_YEAR_END - FIRST_FISCAL_YEAR_END + 1 },
  (_, index) => FIRST_FISCAL_YEAR_END + index,
);

export const MEASUREMENT_MODES = Object.freeze([
  { id: 'nominal', research: null, publicDefault: true },
  { id: 'constant2025', research: 'inflation', publicDefault: false },
  { id: 'nominalPerResident', research: 'population', publicDefault: false },
  { id: 'constant2025PerResident', research: 'inflation-population', publicDefault: false },
  { id: 'pctGdp', research: null, publicDefault: true },
  { id: 'shareOfTotal', research: null, publicDefault: true },
]);

export const DEFINITION_BREAKS = Object.freeze([
  {
    id: 'gst',
    seriesIds: ['revenue.gst', 'revenue.historicalSalesTax', 'revenue.otherTaxesAndDuties'],
    fromYear: 1991,
    toYear: 1992,
    impliesEquivalence: false,
  },
  {
    id: 'chst',
    seriesIds: [
      'transfer.governments.healthAndSocialTransfers',
      'transfer.governments.insuranceMedicalCare',
      'transfer.governments.educationSupport',
      'transfer.governments.canadaAssistancePlan',
      'expense.majorTransfersToGovernments',
    ],
    fromYear: 1997,
    toYear: 2001,
    impliesEquivalence: false,
  },
  {
    id: 'chtCst',
    seriesIds: ['transfer.governments.healthAndSocialTransfers'],
    fromYear: 2005,
    toYear: 2005,
    impliesEquivalence: false,
  },
  {
    id: 'actuarial',
    seriesIds: ['expense.netActuarialLosses', 'expense.directProgramExpenses', 'headline.expenditure'],
    fromYear: 2009,
    toYear: 2009,
    impliesEquivalence: false,
  },
  {
    id: 'pandemic',
    seriesIds: [
      'transfer.persons.covidWorkerSupport',
      'transfer.persons.employmentInsuranceAndSupport',
      'expense.majorTransfersToPersons',
      'expense.directProgramExpenses',
    ],
    fromYear: 2020,
    toYear: 2025,
    impliesEquivalence: false,
  },
  {
    id: 'signedAdjustments',
    seriesIds: [
      'transfer.governments.quebecAbatement',
      'transfer.persons.covidWorkerSupport',
      'revenue.pollutionPricingProceeds',
      'headline.signedBalance',
    ],
    fromYear: 1984,
    toYear: 2026,
    impliesEquivalence: false,
  },
]);

function series(partial) {
  return Object.freeze({
    parentId: null,
    children: [],
    kind: 'flow',
    correspondingTotal: null,
    gdpKey: null,
    compositionLeaf: false,
    ...partial,
  });
}

export const SERIES = Object.freeze([
  series({ id: 'headline.revenue', group: 'headline', correspondingTotal: 'revenue', gdpKey: 'headline.revenue', children: ['revenue.totalTaxRevenue', 'revenue.eiPremiums', 'revenue.pollutionPricingProceeds', 'revenue.otherRevenue'] }),
  series({ id: 'headline.expenditure', group: 'headline', correspondingTotal: 'expense', gdpKey: 'headline.expenditure', children: ['expense.totalProgramExpenses', 'expense.publicDebtCharges'] }),
  series({ id: 'headline.signedBalance', group: 'headline', correspondingTotal: null, gdpKey: 'headline.signedBalance' }),
  series({ id: 'headline.closingAccumulatedDeficit', group: 'headline', kind: 'stock', correspondingTotal: null, gdpKey: 'headline.closingAccumulatedDeficit' }),
  series({ id: 'headline.publicDebtCharges', group: 'headline', correspondingTotal: 'expense', gdpKey: 'expense.publicDebtCharges' }),

  series({ id: 'revenue.totalRevenue', group: 'revenue', parentId: null, correspondingTotal: 'revenue', gdpKey: 'revenue.totalRevenue', children: ['revenue.totalTaxRevenue', 'revenue.eiPremiums', 'revenue.pollutionPricingProceeds', 'revenue.otherRevenue'] }),
  series({ id: 'revenue.totalTaxRevenue', group: 'revenue', parentId: 'revenue.totalRevenue', correspondingTotal: 'revenue', gdpKey: 'revenue.totalTaxRevenue', children: ['revenue.personalIncomeTax', 'revenue.corporateIncomeTax', 'revenue.nonResidentIncomeTax', 'revenue.otherTaxesAndDuties'] }),
  series({ id: 'revenue.personalIncomeTax', group: 'revenue', parentId: 'revenue.totalTaxRevenue', correspondingTotal: 'revenue', gdpKey: 'revenue.personalIncomeTax', compositionLeaf: true }),
  series({ id: 'revenue.corporateIncomeTax', group: 'revenue', parentId: 'revenue.totalTaxRevenue', correspondingTotal: 'revenue', gdpKey: 'revenue.corporateIncomeTax', compositionLeaf: true }),
  series({ id: 'revenue.nonResidentIncomeTax', group: 'revenue', parentId: 'revenue.totalTaxRevenue', correspondingTotal: 'revenue', gdpKey: 'revenue.nonResidentIncomeTax', compositionLeaf: true }),
  series({ id: 'revenue.otherTaxesAndDuties', group: 'revenue', parentId: 'revenue.totalTaxRevenue', correspondingTotal: 'revenue', gdpKey: 'revenue.otherTaxesAndDuties', children: ['revenue.gst', 'revenue.historicalSalesTax', 'revenue.customsDuties', 'revenue.energyTaxes', 'revenue.otherExciseTaxes'] }),
  series({ id: 'revenue.gst', group: 'revenue', parentId: 'revenue.otherTaxesAndDuties', correspondingTotal: 'revenue', compositionLeaf: true }),
  series({ id: 'revenue.historicalSalesTax', group: 'revenue', parentId: 'revenue.otherTaxesAndDuties', correspondingTotal: 'revenue', compositionLeaf: true }),
  series({ id: 'revenue.customsDuties', group: 'revenue', parentId: 'revenue.otherTaxesAndDuties', correspondingTotal: 'revenue', compositionLeaf: true }),
  series({ id: 'revenue.energyTaxes', group: 'revenue', parentId: 'revenue.otherTaxesAndDuties', correspondingTotal: 'revenue', compositionLeaf: true }),
  series({ id: 'revenue.otherExciseTaxes', group: 'revenue', parentId: 'revenue.otherTaxesAndDuties', correspondingTotal: 'revenue', compositionLeaf: true }),
  series({ id: 'revenue.eiPremiums', group: 'revenue', parentId: 'revenue.totalRevenue', correspondingTotal: 'revenue', gdpKey: 'revenue.eiPremiums', compositionLeaf: true }),
  series({ id: 'revenue.pollutionPricingProceeds', group: 'revenue', parentId: 'revenue.totalRevenue', correspondingTotal: 'revenue', gdpKey: 'revenue.pollutionPricingProceeds', compositionLeaf: true }),
  series({ id: 'revenue.otherRevenue', group: 'revenue', parentId: 'revenue.totalRevenue', correspondingTotal: 'revenue', gdpKey: 'revenue.otherRevenue', compositionLeaf: true }),

  series({ id: 'expense.totalExpense', group: 'expense', correspondingTotal: 'expense', gdpKey: 'expense.totalExpense', children: ['expense.totalProgramExpenses', 'expense.publicDebtCharges'] }),
  series({ id: 'expense.totalProgramExpenses', group: 'expense', parentId: 'expense.totalExpense', correspondingTotal: 'expense', gdpKey: 'expense.totalProgramExpenses', children: ['expense.majorTransfersToPersons', 'expense.majorTransfersToGovernments', 'expense.pollutionPricingReturned', 'expense.directProgramExpenses', 'expense.netActuarialLosses'] }),
  series({ id: 'expense.majorTransfersToPersons', group: 'expense', parentId: 'expense.totalProgramExpenses', correspondingTotal: 'expense', gdpKey: 'expense.majorTransfersToPersons', children: ['transfer.persons.oldAgeSecurity', 'transfer.persons.familyAllowanceChildrensBenefits', 'transfer.persons.employmentInsuranceAndSupport', 'transfer.persons.covidWorkerSupport', 'transfer.persons.heatingRelief'] }),
  series({ id: 'expense.majorTransfersToGovernments', group: 'expense', parentId: 'expense.totalProgramExpenses', correspondingTotal: 'expense', gdpKey: 'expense.majorTransfersToGovernments', children: ['transfer.governments.healthAndSocialTransfers', 'transfer.governments.fiscalArrangements', 'transfer.governments.insuranceMedicalCare', 'transfer.governments.educationSupport', 'transfer.governments.canadaAssistancePlan', 'transfer.governments.earlyLearningChildCareTransfers', 'transfer.governments.otherIntergovernmentalTransfers', 'transfer.governments.quebecAbatement'] }),
  series({ id: 'expense.pollutionPricingReturned', group: 'expense', parentId: 'expense.totalProgramExpenses', correspondingTotal: 'expense', gdpKey: 'expense.pollutionPricingReturned', compositionLeaf: true }),
  series({ id: 'expense.directProgramExpenses', group: 'expense', parentId: 'expense.totalProgramExpenses', correspondingTotal: 'expense', gdpKey: 'expense.directProgramExpenses', compositionLeaf: true }),
  series({ id: 'expense.netActuarialLosses', group: 'expense', parentId: 'expense.totalProgramExpenses', correspondingTotal: 'expense', gdpKey: 'expense.netActuarialLosses', compositionLeaf: true }),
  series({ id: 'expense.publicDebtCharges', group: 'expense', parentId: 'expense.totalExpense', correspondingTotal: 'expense', gdpKey: 'expense.publicDebtCharges', compositionLeaf: true }),

  series({ id: 'transfer.persons.oldAgeSecurity', group: 'transfer', parentId: 'expense.majorTransfersToPersons', correspondingTotal: 'expense' }),
  series({ id: 'transfer.persons.familyAllowanceChildrensBenefits', group: 'transfer', parentId: 'expense.majorTransfersToPersons', correspondingTotal: 'expense' }),
  series({ id: 'transfer.persons.employmentInsuranceAndSupport', group: 'transfer', parentId: 'expense.majorTransfersToPersons', correspondingTotal: 'expense' }),
  series({ id: 'transfer.persons.covidWorkerSupport', group: 'transfer', parentId: 'expense.majorTransfersToPersons', correspondingTotal: 'expense' }),
  series({ id: 'transfer.persons.heatingRelief', group: 'transfer', parentId: 'expense.majorTransfersToPersons', correspondingTotal: 'expense' }),

  series({ id: 'transfer.governments.healthAndSocialTransfers', group: 'transfer', parentId: 'expense.majorTransfersToGovernments', correspondingTotal: 'expense' }),
  series({ id: 'transfer.governments.fiscalArrangements', group: 'transfer', parentId: 'expense.majorTransfersToGovernments', correspondingTotal: 'expense' }),
  series({ id: 'transfer.governments.insuranceMedicalCare', group: 'transfer', parentId: 'expense.majorTransfersToGovernments', correspondingTotal: 'expense' }),
  series({ id: 'transfer.governments.educationSupport', group: 'transfer', parentId: 'expense.majorTransfersToGovernments', correspondingTotal: 'expense' }),
  series({ id: 'transfer.governments.canadaAssistancePlan', group: 'transfer', parentId: 'expense.majorTransfersToGovernments', correspondingTotal: 'expense' }),
  series({ id: 'transfer.governments.earlyLearningChildCareTransfers', group: 'transfer', parentId: 'expense.majorTransfersToGovernments', correspondingTotal: 'expense' }),
  series({ id: 'transfer.governments.otherIntergovernmentalTransfers', group: 'transfer', parentId: 'expense.majorTransfersToGovernments', correspondingTotal: 'expense' }),
  series({ id: 'transfer.governments.quebecAbatement', group: 'transfer', parentId: 'expense.majorTransfersToGovernments', correspondingTotal: 'expense' }),
]);

export const SERIES_BY_ID = Object.freeze(Object.fromEntries(SERIES.map(item => [item.id, item])));

export const HEADLINE_SERIES_IDS = Object.freeze([
  'headline.revenue',
  'headline.expenditure',
  'headline.signedBalance',
  'headline.closingAccumulatedDeficit',
  'headline.publicDebtCharges',
]);

export const REVENUE_COMPOSITION_IDS = Object.freeze(
  SERIES.filter(item => item.group === 'revenue' && item.compositionLeaf).map(item => item.id),
);

export const EXPENSE_COMPOSITION_IDS = Object.freeze([
  'expense.majorTransfersToPersons',
  'expense.majorTransfersToGovernments',
  'expense.pollutionPricingReturned',
  'expense.directProgramExpenses',
  'expense.netActuarialLosses',
  'expense.publicDebtCharges',
]);

export function fiscalYearLabel(fiscalYearEnd) {
  const start = fiscalYearEnd - 1;
  return `${start}–${String(fiscalYearEnd).slice(-2)}`;
}

export function breaksForSeries(seriesId, startYear, endYear) {
  return DEFINITION_BREAKS.filter(item => (
    item.seriesIds.includes(seriesId)
    && item.toYear >= startYear
    && item.fromYear <= endYear
  ));
}
