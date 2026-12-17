import { computeFederalBPAForIncome, computeMedicalExpensesThreshold } from './taxCalculations.js';

// Annual return calculations (CAD). Sources and coverage: dev-notes/tax-accuracy/federal-quebec-sources.md.
const FEDERAL_PRINTED_BASES = {
  2023: [0, 8003.85, 18942.24, 34207.62, 54578.67],
  2024: [0, 8380.05, 19832.58, 35815.30, 57143.93],
  2025: [0, 8319.38, 20081.25, 36495.57, 58399.85],
  2026: null, // No final T1 yet: keep full precision through the marginal slices.
};
const FEDERAL_TOP_UP_RATE = { 2025: 0.0345, 2026: 0.0714 };
const QUEBEC_RULES = {
  2023: { workerCap: 1315, fundFloor: 16780, fundSecondTier: 58350 },
  2024: { workerCap: 1380, fundFloor: 17630, fundSecondTier: 61315 },
  2025: { workerCap: 1420, fundFloor: 18130, fundSecondTier: 63060 },
  2026: { workerCap: 1450, fundFloor: 18500, fundSecondTier: 64355 },
};

const cents = (value) => Math.round((value + Number.EPSILON * Math.max(1, Math.abs(value))) * 100) / 100;
const positive = (value) => Math.max(0, value);

function amount(value, name) {
  if (!Number.isFinite(value)) throw new TypeError(`${name} must be a finite annual amount`);
  return value;
}

function bracketDetails(taxableIncome, brackets, printedBases) {
  if (!Array.isArray(brackets) || brackets.length === 0) throw new TypeError('Annual tax brackets are required');
  let lowerBound = 0;
  let accumulated = 0;
  for (const [index, { upTo, rate }] of brackets.entries()) {
    if (taxableIncome <= (upTo ?? Infinity)) {
      const bracketBase = printedBases?.[index] ?? accumulated;
      const marginalAmount = cents((taxableIncome - lowerBound) * rate);
      return {
        gross: printedBases
          ? cents(bracketBase + marginalAmount)
          : cents(bracketBase + (taxableIncome - lowerBound) * rate),
        bracketBase: cents(bracketBase),
        bracketLowerBound: lowerBound,
        marginalRate: rate,
        marginalAmount,
      };
    }
    accumulated += (upTo - lowerBound) * rate;
    lowerBound = upTo;
  }
  throw new RangeError('Annual tax brackets must cover taxable income');
}

/**
 * T1 federal liability for a full-year resident. Dividends are actual cash
 * Canadian dividends; pensionCredit, eiCredit and qpipCredit are eligible
 * contribution amounts before the non-refundable credit rate is applied.
 * The supplied federal income bases already include deductions and gross-ups.
 */
export function calculateFederalTax({
  year,
  region,
  params,
  netIncome,
  taxableIncome,
  employmentIncome = 0,
  eligibleDividends = 0,
  ineligibleDividends = 0,
  pensionCredit = 0,
  eiCredit = 0,
  qpipCredit = 0,
  medicalExpenses = 0,
  qualifiesForQuebecAbatement = region === 'QC',
}) {
  if (!Object.hasOwn(FEDERAL_PRINTED_BASES, year)) throw new RangeError(`Unsupported federal tax year: ${year}`);
  const { federalBrackets, federalBasicPersonalAmount, bpaPhaseOut, credits: annualCredits } = params;
  const net = positive(amount(netIncome, 'Net income'));
  const taxable = positive(amount(taxableIncome, 'Taxable income'));
  const bracket = bracketDetails(taxable, federalBrackets, FEDERAL_PRINTED_BASES[year]);
  const rate = federalBrackets[0].rate;
  const basicPersonalAmount = cents(computeFederalBPAForIncome(federalBasicPersonalAmount, bpaPhaseOut, net));
  const employmentAmount = cents(Math.min(annualCredits.employmentAmount, positive(employmentIncome)));
  const medicalThreshold = cents(computeMedicalExpensesThreshold(net, annualCredits.medicalExpensesThreshold));
  const medicalAmount = cents(positive(medicalExpenses - medicalThreshold));

  // T1 lines 33500 and 33800: apply the rate to the sum, not each component.
  const eligibleQpip = region === 'QC' ? qpipCredit : 0;
  const creditAmount = cents(basicPersonalAmount + employmentAmount + pensionCredit + eiCredit
    + eligibleQpip + medicalAmount);
  const basicCredits = cents(creditAmount * rate);
  // Federal Worksheet line 34990 uses dollar credits (not income). No
  // Schedule 9 donations are claimed in this estimator.
  const topUpCredit = cents(positive(basicCredits - cents(federalBrackets[0].upTo * rate))
    * (FEDERAL_TOP_UP_RATE[year] ?? 0));
  const nonRefundableCredits = cents(basicCredits + topUpCredit);

  // Federal Worksheet line 40425: gross up actual dividends only for the credit.
  const eligibleTaxableDividends = cents(positive(eligibleDividends) * 1.38);
  const ineligibleTaxableDividends = cents(positive(ineligibleDividends) * 1.15);
  const dividendCredit = cents(cents(eligibleTaxableDividends * 0.150198)
    + cents(ineligibleTaxableDividends * 0.090301));
  const credits = Math.min(bracket.gross, cents(nonRefundableCredits + dividendCredit));
  const base = cents(bracket.gross - credits); // Line 42900
  const abatement = region === 'QC' && qualifiesForQuebecAbatement ? cents(base * 0.165) : 0; // Line 44000

  return {
    ...bracket,
    credits,
    base,
    tax: cents(base - abatement),
    netIncome: net,
    taxableIncome: taxable,
    basicPersonalAmount,
    employmentAmount,
    medicalThreshold,
    medicalAmount,
    creditAmount,
    creditRate: rate,
    basicCredits,
    topUpCredit,
    nonRefundableCredits,
    eligibleTaxableDividends,
    ineligibleTaxableDividends,
    dividendCredit,
    abatement,
  };
}

// Generic separated/widowed statuses do not determine Québec TP-1 line 12.
// In those cases (or if no general status was selected), use a direct answer.
export function resolveQuebecMedicalSpouseStatus(maritalStatus, hadSpouse) {
  const status = String(maritalStatus ?? '').trim().toLowerCase();
  if (status === 'married' || status === 'married or common-law') return 'spouse';
  if (status === 'single' || status === 'divorced') return 'no-spouse';
  if (hadSpouse === true) return 'spouse';
  if (hadSpouse === false) return 'no-spouse';
  return 'unknown';
}

/**
 * Québec TP-1 liability, excluding EI, QPP and QPIP accounted for separately.
 * Input net and taxable incomes include common deductions and gross-ups but not
 * Québec line 201. quebecIncomeAdjustment is a signed Québec-only difference
 * applied to both bases (e.g. an RL-1 taxable benefit not present on the T4).
 * Dividends are actual cash Canadian dividends. Other Schedule F income must
 * qualify for that schedule; pass line 70 directly for cases with other adjustments.
 * hadSpouse answers TP-1 line 12 when maritalStatus alone cannot determine it.
 * spouseNetIncome is the annual line 275 amount, not the spouse's gross pay.
 */
export function calculateQuebecTax({
  year,
  brackets,
  bpa,
  netIncome,
  taxableIncome,
  employmentIncome = 0,
  selfEmploymentIncome = 0,
  eligibleDividends = 0,
  ineligibleDividends = 0,
  medicalExpenses = 0,
  maritalStatus,
  hadSpouse,
  spouseNetIncome,
  quebecIncomeAdjustment = 0,
  healthServicesFundIncome,
  healthServicesFundDeduction = 0,
  taxableCapitalGains = 0,
  otherIncome = 0,
}) {
  if (!Object.hasOwn(QUEBEC_RULES, year)) throw new RangeError(`Unsupported Québec tax year: ${year}`);
  const { workerCap, fundFloor, fundSecondTier } = QUEBEC_RULES[year];
  const workerDeduction = cents(Math.min(workerCap, 0.06
    * (positive(employmentIncome) + positive(selfEmploymentIncome))));
  const incomeAdjustment = amount(quebecIncomeAdjustment, 'Québec income adjustment') - workerDeduction;
  const net = cents(positive(amount(netIncome, 'Net income') + incomeAdjustment));
  const taxable = cents(positive(amount(taxableIncome, 'Taxable income') + incomeAdjustment));
  const bracket = bracketDetails(taxable, brackets);
  const basicPersonalAmount = amount(bpa, 'Québec basic personal amount');

  const bpaCredit = cents(basicPersonalAmount * 0.14); // Lines 350 and 377.1
  const spouseStatus = resolveQuebecMedicalSpouseStatus(maritalStatus, hadSpouse);
  const spouseIncomeKnown = Number.isFinite(spouseNetIncome) && spouseNetIncome >= 0;
  const familyNetIncome = spouseStatus === 'no-spouse' ? net
    : spouseStatus === 'spouse' && spouseIncomeKnown ? net + spouseNetIncome : null;
  // Schedule B parts A and C: a missing line 275 is not a reported zero.
  const medicalThreshold = familyNetIncome === null ? null : cents(familyNetIncome * 0.03);
  const medicalAmount = medicalThreshold === null ? 0 : cents(positive(medicalExpenses - medicalThreshold));
  const medicalCredit = cents(medicalAmount * 0.20); // Lines 381 and 389
  const nonRefundableCredits = cents(bpaCredit + medicalCredit); // Line 399
  const eligibleCash = positive(eligibleDividends);
  const ineligibleCash = positive(ineligibleDividends);
  // Lines 166/167 are cash (not grossed-up line 128).
  const dividendCredit = cents(eligibleCash * 0.16146 + ineligibleCash * 0.03933);
  const credits = Math.min(bracket.gross, cents(nonRefundableCredits + dividendCredit));
  const base = cents(bracket.gross - credits); // Line 432

  // Schedule F removes employment income and dividend gross-up from total income.
  // Only its own deductions apply; e.g. it does not deduct line 201 or RRSPs.
  const fundIncome = cents(positive(amount(healthServicesFundIncome ?? (
    selfEmploymentIncome + eligibleCash + ineligibleCash + taxableCapitalGains + otherIncome
    - healthServicesFundDeduction
  ), 'Income subject to the Québec health services fund contribution')));
  const healthServicesFund = cents(fundIncome <= fundSecondTier
    ? Math.min(150, positive(fundIncome - fundFloor) * 0.01)
    : Math.min(1000, 150 + (fundIncome - fundSecondTier) * 0.01)); // Line 446

  return {
    ...bracket,
    credits,
    base,
    tax: cents(base + healthServicesFund),
    netIncome: net,
    taxableIncome: taxable,
    workerDeduction,
    basicPersonalAmount,
    bpaCredit,
    medicalThreshold,
    medicalAmount,
    medicalCredit,
    nonRefundableCredits,
    dividendCredit,
    healthServicesFundIncome: fundIncome,
    healthServicesFund,
  };
}
