// Annual contribution and income lines for an ordinary full-year resident.
// See dev-notes/tax-accuracy/annual-income-sources.md for forms and scope.
const SUPPORTED_REGIONS = new Set([
  'AB', 'BC', 'MB', 'NB', 'NL', 'NS', 'NT', 'NU', 'ON', 'PE', 'QC', 'SK', 'YT',
]);
const QPIP_SELF_EMPLOYED_RATE = { 2023: 0.00878, 2024: 0.00878, 2025: 0.00878, 2026: 0.00764 };
const MIN_INSURABLE_EARNINGS = 2000;

const nonnegative = value => Math.max(0, value);
const cents = amount => {
  const scaled = amount * 100;
  return Math.round(scaled + Math.abs(scaled) * Number.EPSILON) / 100;
};

function amountOrZero(value, name) {
  const amount = value ?? 0;
  if (!Number.isFinite(amount) || amount < 0) {
    throw new RangeError(`${name} must be a finite, non-negative amount`);
  }
  return amount;
}

function calculatePension(wages, netBusiness, { base, add }) {
  const firstCeiling = base.ympe ?? base.mpe;
  const firstAdditionalRate = base.firstEnhancedRate ?? 0.01;
  const baseRate = base.rate - firstAdditionalRate;
  const secondFloor = add?.min ?? firstCeiling;

  const firstTier = earnings => nonnegative(Math.min(earnings, firstCeiling) - base.ybe);
  const secondTier = earnings => add?.rate
    ? nonnegative(Math.min(earnings, add.maxPensionableEarnings) - secondFloor)
    : 0;

  const employeeFirst = firstTier(wages);
  const employeeSecond = secondTier(wages);
  const combinedEarnings = wages + netBusiness;
  // Schedule 8: allocate the one exemption and both ceilings to wages first.
  // With the required amounts already withheld and no T4 adjustments, the
  // self-employed bases are the unused difference in each combined tier.
  const selfEmployedFirst = firstTier(combinedEarnings) - employeeFirst;
  const selfEmployedSecond = secondTier(combinedEarnings) - employeeSecond;
  const employeeBase = cents(Math.min(employeeFirst * baseRate, base.max * baseRate / base.rate));
  const employeeFirstAdditional = cents(Math.min(employeeFirst * firstAdditionalRate, base.max * firstAdditionalRate / base.rate));
  const employeeSecondAdditional = cents(Math.min(employeeSecond * (add?.rate ?? 0), add?.max ?? 0));
  const selfEmployedBase = cents(selfEmployedFirst * baseRate * 2);
  const selfEmployedFirstAdditional = cents(selfEmployedFirst * firstAdditionalRate * 2);
  const selfEmployedSecondAdditional = cents(selfEmployedSecond * (add?.rate ?? 0) * 2);
  const cppBase = cents(employeeBase + selfEmployedBase);
  const cppFirstAdditional = cents(employeeFirstAdditional + selfEmployedFirstAdditional);
  const cpp2 = cents(employeeSecondAdditional + selfEmployedSecondAdditional);
  const enhancedDeduction = cents(cppFirstAdditional + cpp2);
  const halfSelfEmployedBase = cents(selfEmployedBase / 2);

  return {
    pension: cents(cppBase + cppFirstAdditional + cpp2),
    pensionCredit: cents(employeeBase + halfSelfEmployedBase),
    enhancedDeduction,
    pensionDeduction: cents(enhancedDeduction + halfSelfEmployedBase),
    pensionBreakdown: {
      cppBase,
      cppFirstAdditional,
      cpp2,
      employee: {
        base: employeeBase,
        firstAdditional: employeeFirstAdditional,
        secondAdditional: employeeSecondAdditional,
      },
      selfEmployed: {
        base: selfEmployedBase,
        firstAdditional: selfEmployedFirstAdditional,
        secondAdditional: selfEmployedSecondAdditional,
      },
    },
  };
}

function employeePremium(wages, params) {
  return cents(Math.min(Math.min(wages, params.maxInsurableEarnings) * params.rate, params.max));
}

function calculateEi(wages, params) {
  const withheld = employeePremium(wages, params);
  // T2204 lines 7–8, 15–16 and Employment Insurance Act s. 96(4)–(5).
  // Just over $2,000, a partial refund can leave exactly $2,000 after EI.
  const earningsOverMinimum = nonnegative(wages - MIN_INSURABLE_EARNINGS);
  const credit = cents(Math.min(withheld, earningsOverMinimum));
  const overpayment = cents(withheld - credit);
  const refund = overpayment > 1 ? overpayment : 0;
  return { ei: cents(withheld - refund), eiCredit: credit, eiRefund: refund };
}

function calculateQpip(year, wages, netBusiness, params) {
  if (!params) return { qpip: 0, qpipCredit: 0, qpipDeduction: 0, qpipRefund: 0 };

  const employee = employeePremium(wages, params);
  // Schedule R: the eligibility test is combined, and wages use the ceiling first.
  if (wages + netBusiness < MIN_INSURABLE_EARNINGS) {
    return { qpip: 0, qpipCredit: 0, qpipDeduction: 0, qpipRefund: employee };
  }

  const businessInsurable = Math.min(netBusiness, nonnegative(params.maxInsurableEarnings - wages));
  const selfEmployedRate = QPIP_SELF_EMPLOYED_RATE[year];
  const selfEmployed = cents(businessInsurable * selfEmployedRate);
  // Schedule 10 Part A / TP-1 Schedule R. For 2026 use the statutory
  // difference between the published self-employed and employee rates.
  const deduction = year === 2026
    ? cents(selfEmployed - cents(businessInsurable * params.rate))
    : cents(selfEmployed * 0.43736);

  return {
    qpip: cents(employee + selfEmployed),
    qpipCredit: cents(employee + selfEmployed - deduction),
    qpipDeduction: deduction,
    qpipRefund: 0,
  };
}

/**
 * All inputs and outputs are CAD. Only salary is per period. Region is the
 * two-letter CRA jurisdiction code; contributions are for that region and year.
 * The *Credit outputs are eligible premium amounts, not tax dollars. Cash
 * contributions are net of modeled refunds, which are also returned for reference.
 */
export function calculateAnnualIncome({
  year,
  region,
  contributions,
  salary,
  periodMultiplier = 1,
  selfEmploymentIncome,
  otherIncome,
  eligibleDividends,
  ineligibleDividends,
  capitalGains,
  rrspDeduction,
}) {
  const incomeYear = Number(year);
  if (!Object.hasOwn(QPIP_SELF_EMPLOYED_RATE, incomeYear)) {
    throw new RangeError(`Unsupported income year: ${year}`);
  }
  if (!SUPPORTED_REGIONS.has(region)) {
    throw new RangeError(`Unsupported tax region: ${region}`);
  }
  if (!Number.isFinite(periodMultiplier) || periodMultiplier <= 0) {
    throw new RangeError('periodMultiplier must be finite and greater than zero');
  }
  if (!contributions?.pensionPlan?.base || !contributions?.ei || (region === 'QC' && !contributions.qpip)) {
    throw new TypeError('Annual contribution parameters are required for the selected region and year');
  }

  const employment = cents(amountOrZero(salary, 'salary') * periodMultiplier);
  const business = amountOrZero(selfEmploymentIncome, 'selfEmploymentIncome');
  const other = amountOrZero(otherIncome, 'otherIncome');
  const eligible = amountOrZero(eligibleDividends, 'eligibleDividends');
  const ineligible = amountOrZero(ineligibleDividends, 'ineligibleDividends');
  const gains = amountOrZero(capitalGains, 'capitalGains');
  const rrsp = amountOrZero(rrspDeduction, 'rrspDeduction');
  const grossedUpEligibleDividends = cents(eligible * 1.38);
  const grossedUpIneligibleDividends = cents(ineligible * 1.15);
  const taxableCapitalGains = cents(gains * 0.5);
  const grossCash = cents(employment + business + other + eligible + ineligible + gains);
  const totalIncome = cents(employment + business + other + grossedUpEligibleDividends
    + grossedUpIneligibleDividends + taxableCapitalGains);

  const pension = calculatePension(employment, business, contributions.pensionPlan);
  const ei = calculateEi(employment, contributions.ei);
  const qpip = calculateQpip(incomeYear, employment, business, region === 'QC' ? contributions.qpip : null);
  const netIncome = cents(nonnegative(totalIncome - rrsp - pension.pensionDeduction - qpip.qpipDeduction));

  return {
    employmentIncome: employment,
    selfEmploymentIncome: business,
    otherIncome: other,
    eligibleDividends: eligible,
    ineligibleDividends: ineligible,
    grossedUpEligibleDividends,
    grossedUpIneligibleDividends,
    capitalGains: gains,
    taxableCapitalGains,
    rrspDeduction: rrsp,
    grossCash,
    totalIncome,
    netIncome,
    taxableIncome: netIncome,
    ...pension,
    ...ei,
    ...qpip,
  };
}
