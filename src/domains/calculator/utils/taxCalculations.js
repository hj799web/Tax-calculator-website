import { getContributionsForProvince } from '../constants/annualParameters.js';

/**
 * Calculate tax based on progressive tax brackets
 * @param {number} taxable - The taxable amount
 * @param {Array<{rate: number, upTo: number}>} brackets - Array of tax brackets
 * @returns {number} The calculated tax amount
 */
export function calculateBracketTax(taxable, brackets) {
  let tax = 0;
  let previousUpTo = 0;
  for (const bracket of brackets) {
    if (taxable > bracket.upTo) {
      const slice = bracket.upTo - previousUpTo;
      tax += slice * bracket.rate;
      previousUpTo = bracket.upTo;
    } else {
      const slice = taxable - previousUpTo;
      tax += slice * bracket.rate;
      break;
    }
  }
  return Math.max(tax, 0);
}

/**
 * Calculate dividend tax credits
 * @param {number} eligibleDividends - Amount of eligible dividends
 * @param {number} ineligibleDividends - Amount of ineligible dividends
 * @returns {number} Total dividend tax credit
 */
export function calculateDividendTaxCredit(eligibleDividends, ineligibleDividends) {
  const grossedUpEligible = eligibleDividends * 1.38;
  const grossedUpIneligible = ineligibleDividends * 1.15;
  const fedEligibleCredit = 0.150198 * grossedUpEligible;
  const fedIneligibleCredit = 0.090301 * grossedUpIneligible;
  return fedEligibleCredit + fedIneligibleCredit;
}

/**
 * Calculate effective basic personal amount based on marital status
 * @param {number} baseAmount - Base basic personal amount
 * @param {string} maritalStatus - Marital status
 * @returns {number} Effective basic personal amount
 */
export function calculateEffectiveBPA(baseAmount) {
  return baseAmount;
}

/**
 * Calculate Quebec abatement (reduces federal tax)
 * @param {number} federalBasicTax - Federal basic tax before credits
 * @returns {number} Quebec abatement amount
 */
export function calculateQuebecAbatement(federalBasicTax) {
  return federalBasicTax * 0.165; // 16.5% reduction
}

// These wrappers preserve the public helper contracts for the companion checker.
// All year lookups use the same validated annual parameters as the calculator.
function calculatePension(income, isSelfEmployed, { pensionPlan: { base, add } }) {
  const first = Math.max(0, Math.min(income, base.ympe ?? base.mpe) - base.ybe);
  const second = Math.max(0, Math.min(income, add.maxPensionableEarnings) - add.min);
  const employee = Math.min(first * base.rate, base.max) + Math.min(second * add.rate, add.max);
  return employee * (isSelfEmployed ? 2 : 1);
}

export function calculateCppContributions(income, isSelfEmployed, paramsOrYear) {
  const params = typeof paramsOrYear === 'object' ? paramsOrYear : getContributionsForProvince(paramsOrYear, 'ON');
  return calculatePension(income, isSelfEmployed, params);
}

export function calculateQppContributions(income, isSelfEmployed, paramsOrYear) {
  const params = typeof paramsOrYear === 'object' ? paramsOrYear : getContributionsForProvince(paramsOrYear, 'QC');
  return calculatePension(income, isSelfEmployed, params);
}

function calculatePremium(income, { rate, max }) {
  return Math.min(Math.max(0, income) * rate, max);
}

export function calculateEiPremiumYearAware(income, provinceOrParams, year) {
  const params = typeof provinceOrParams === 'object'
    ? provinceOrParams
    : getContributionsForProvince(year, provinceOrParams).ei;
  return calculatePremium(income, params);
}

export function calculateQpipContributionYearAware(income, paramsOrYear) {
  const params = typeof paramsOrYear === 'object' ? paramsOrYear : getContributionsForProvince(paramsOrYear, 'QC');
  return calculatePremium(income, params.qpip ?? params);
}

/** Income-tested federal or Yukon basic personal amount (annual net income). */
export function computeFederalBPAForIncome(maximum, { start, end, floor }, netIncome) {
  const fraction = Math.max(0, Math.min(1, (netIncome - start) / (end - start)));
  return maximum - fraction * (maximum - floor);
}

/** Federal ordinary medical expense threshold (annual net income). */
export function computeMedicalExpensesThreshold(netIncome, fixedThreshold) {
  return Math.min(fixedThreshold, Math.max(0, netIncome) * 0.03);
}
