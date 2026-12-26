export const FORECAST_VINTAGE = '2026-11-05';
export const FISCAL_REFERENCE_VINTAGE = '2026-11-06';
export const PORTFOLIO_DETAIL_REVISION = '2026-12-20';
export const PROJECTION_MODEL_REVISION = '2026-12-22';
export const PROJECTION_SCHEMA_VERSION = 1;
export const STATCAN_GDP_VINTAGE = '2026-11-30';
export const INTEREST_MODE_REFERENCE = 'referenceOnly';
export const INTEREST_MODE_PROXY = 'incrementalProxy';

export const FORECAST_YEARS = [2027, 2028, 2029, 2030, 2031];

export const ADJUSTABLE_REVENUE_LINES = [
  'personalIncomeTax',
  'corporateIncomeTax',
  'nonResidentIncomeTax',
  'gst',
  'customsDuties',
  'combinedOtherExciseTaxesDuties',
  'eiPremiums',
];

export const ADJUSTABLE_PROGRAM_LINES = [
  'oldAgeSecurity',
  'employmentInsurance',
  'childrensBenefits',
  'canadaHealthTransfer',
  'canadaSocialTransfer',
  'earlyLearningChildCare',
  'otherDirectProgramExpenses',
];

export const DIRECT_REVENUE_CARRY = [
  'personalIncomeTax',
  'corporateIncomeTax',
  'nonResidentIncomeTax',
  'gst',
  'customsDuties',
  'eiPremiums',
];

export const DIRECT_PROGRAM_CARRY = [
  'oldAgeSecurity',
  'childrensBenefits',
  'employmentInsurance',
  'canadaHealthTransfer',
  'canadaSocialTransfer',
];

export const UNSUPPORTED_CARRY_LEAVES = [
  'fiscalArrangements',
  'otherIntergovernmentalTransfers',
  'otherTransferPayments',
  'earlyLearningChildCareTransfers',
];

export function fiscalYearLabel(endingYear) {
  return `${endingYear - 1}-${String(endingYear).slice(2)}`;
}

export function validateEconomicReference(dataset) {
  const errors = [];
  if (dataset.forecastVintage !== FORECAST_VINTAGE) errors.push('Unexpected forecast vintage');
  if (dataset.fiscalVintage !== FISCAL_REFERENCE_VINTAGE) errors.push('Unexpected fiscal vintage');
  if (!Array.isArray(dataset.baseline) || dataset.baseline.length !== 5) {
    errors.push('Expected five forecast years');
  }
  if (!Array.isArray(dataset.historical) || dataset.historical.length !== 5) {
    errors.push('Expected five historical anchor years');
  }
  for (const year of dataset.historical || []) {
    if (year.nominalGdpMillions !== null) {
      errors.push(`${year.fiscalYearEnd} historical GDP must stay null on the forecast fixture`);
    }
  }
  for (const year of dataset.baseline || []) {
    const revenueResidual = year.revenue - Object.values(year.revenueComponents).reduce((sum, value) => sum + value, 0);
    const programResidual = year.programExpenseExcludingActuarial
      - Object.values(year.programExpenseComponents).reduce((sum, value) => sum + value, 0);
    if (Math.abs(revenueResidual - year.derivedRoundingResiduals.revenue) > 1e-9) {
      errors.push(`${year.fiscalYearEnd} revenue rounding residual mismatch`);
    }
    if (Math.abs(programResidual - year.derivedRoundingResiduals.programExpense) > 1e-9) {
      errors.push(`${year.fiscalYearEnd} program rounding residual mismatch`);
    }
  }
  return errors;
}

export function validateStatcanGdp(dataset) {
  const errors = [];
  if (dataset.releaseDate !== STATCAN_GDP_VINTAGE) errors.push('Unexpected StatCan GDP vintage');
  if (dataset.vector !== 'v1592185792') errors.push('Unexpected StatCan GDP vector');
  if (dataset.table !== '36-10-0699-01') errors.push('Unexpected StatCan table');
  if (!Array.isArray(dataset.years) || dataset.years.length !== 5) {
    errors.push('Expected five StatCan GDP years');
  }
  for (const year of dataset.years || []) {
    if (!Number.isFinite(year.nominalGdpMillions) || year.nominalGdpMillions <= 0) {
      errors.push(`Invalid StatCan GDP for ${year.calendarYear}`);
    }
  }
  return errors;
}
