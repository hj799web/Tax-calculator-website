import { calculateBracketTax } from './taxCalculations.js';

// Annual Form 428 values; source references and 2026 limitations are documented
// in dev-notes/tax-accuracy/regional-sources.md.
const yearIndex = { 2023: 0, 2024: 1, 2025: 2, 2026: 3 };
const creditRates = {
  AB: [0.1, 0.1, 0.08, 0.08],
  BC: [0.0506, 0.0506, 0.0506, 0.056],
  MB: [0.108, 0.108, 0.108, 0.108],
  NB: [0.094, 0.094, 0.094, 0.094],
  NL: [0.087, 0.087, 0.087, 0.087],
  NS: [0.0879, 0.0879, 0.0879, 0.0879],
  NT: [0.059, 0.059, 0.059, 0.059],
  NU: [0.04, 0.04, 0.04, 0.04],
  ON: [0.0505, 0.0505, 0.0505, 0.0505],
  PE: [0.098, 0.0965, 0.095, 0.095],
  SK: [0.105, 0.105, 0.105, 0.105],
  YT: [0.064, 0.064, 0.064, 0.064],
};

const medicalCeilings = {
  AB: [2714, 2828, 2884, 2942],
  BC: [2491, 2616, 2689, 2748],
  MB: [1728, 1728, 1728, 1728],
  NB: [2602, 2724, 2798, 2854],
  NL: [2261, 2356, 2410, 2437],
  NS: [1637, 1637, 1637, 1637],
  NT: [2635, 2759, 2834, 2890],
  NU: [2635, 2759, 2834, 2890],
  ON: [2685, 2806, 2885, 2940],
  PE: [1678, 1678, 1678, 1678],
  SK: [2493, 2610, 2681, 2735],
  YT: [2635, 2759, 2834, 2890],
};

// Worksheet 428 line 61520 rates on the taxable (grossed-up) dividend.
const eligibleDividendRates = {
  AB: 0.0812, BC: 0.12, MB: 0.08, NB: 0.14, NL: 0.063, NS: 0.0885,
  NT: 0.115, NU: 0.0551, ON: 0.10, PE: 0.105, SK: 0.11, YT: 0.1202,
};
const ineligibleDividendRates = {
  AB: [0.0218, 0.0218, 0.0218, 0.0218],
  BC: [0.0196, 0.0196, 0.0196, 0.0196],
  MB: [0.007835, 0.007835, 0.007835, 0.007835],
  NB: [0.0275, 0.0275, 0.0275, 0.0275],
  NL: [0.032, 0.032, 0.032, 0.032],
  NS: [0.0299, 0.0299, 0.015, 0.015],
  NT: [0.06, 0.06, 0.06, 0.06],
  NU: [0.0261, 0.0261, 0.0261, 0.0261],
  ON: [0.029863, 0.029863, 0.029863, 0.029863],
  PE: [0.013, 0.013, 0.013, 0.013],
  SK: [0.02105, 0.02519, 0.02519, 0.02519],
  YT: [0.0067, 0.0067, 0.0067, 0.0067],
};

// Printed Form 428 Part A tax entering each band. Published bases sometimes
// differ by a cent from rounding a sum of unrounded progressive slices.
const printedBases = {
  AB: [
    [0, 14229.20, 17644.28, 25043.49, 40980.25],
    [0, 14826.90, 18385.26, 26095.30, 42701.40],
    [0, 4800, 13923.40, 17553.04, 25417.13, 42355.31],
  ],
  BC: [
    [0, 2310.09, 5825.60, 7245.73, 10006.56, 16666.10, 28109.25],
    [0, 2425.61, 6116.84, 7607.94, 10506.91, 17499.40, 29514.76],
    [0, 2493.52, 6288.15, 7820.94, 10801.15, 17989.30, 30341.16],
  ],
  MB: [[0, 3978.94, 9433.77], [0, 5076, 11833.50], [0, 5076, 11833.50]],
  NB: [
    [0, 4485.21, 11165.45, 24177.45],
    [0, 4696.05, 11690.17, 25313.85],
    [0, 4822.76, 12005.88, 25997.24],
  ],
  NL: [
    [0, 3606.76, 9617.88, 19905.89, 30445.63, 41832.81, 96900.81, 209684.31],
    [0, 3758.23, 10021.79, 20741.93, 31724.36, 43589.90, 100970.65, 218491.06],
    [0, 3844.70, 10252.25, 21219.03, 32454.04, 44592.23, 103292.95, 223516.33],
  ],
  NS: [
    [0, 2600.96, 7024.67, 12662.46, 22637.46],
    [0, 2600.96, 7024.67, 12662.46, 22637.46],
    [0, 2681.57, 7242.51, 13055.01, 23339.23],
  ],
  NT: [[0, 2851.23, 7007.53, 14386.58], [0, 2985.22, 7336.91, 15062.80], [0, 3065.88, 7534.95, 15469.47]],
  NU: [[0, 2035.08, 5596.47, 11327.22], [0, 2130.72, 5859.55, 11859.67], [0, 2188.28, 6017.70, 12179.82]],
  ON: [
    [0, 2486.17, 6990.89, 12742.42, 21254.42],
    [0, 2598.02, 7305.52, 12562.54, 21074.54],
    [0, 2670.74, 7510.09, 12445.60, 20957.60],
  ],
  PE: [[0, 3134.43, 7548.36], [0, 3151.30, 7466.15, 14240.54, 20540.54], [0, 3166.16, 7386.04, 14083.15, 20250.15]],
  SK: [[0, 5220.60, 16762.85], [0, 5465.99, 17550.61], [0, 5613.62, 18024.49]],
  YT: [
    [0, 3414.98, 8217.20, 14616.91, 57441.87],
    [0, 3575.49, 8603.43, 15303.88, 57133.64],
    [0, 3672, 8835.75, 15717.14, 56948.24],
  ],
};

const ontario = [
  { basicReduction: 274, surtax: [5315, 6802] },
  { basicReduction: 286, surtax: [5554, 7108] },
  { basicReduction: 294, surtax: [5710, 7307] },
  { basicReduction: 300, surtax: [5818, 7446] },
];

// For single filers, adjusted family income equals net income assuming no
// UCCB or RDSP adjustments. BC's reduction is individual regardless of status.
const lowIncomeReduction = {
  BC: [[521, 547, 562, 690], [23179, 24338, 25020, 25570], 0.0356, [37814, 39703, 40807, 44952]],
  NB: [[746, 781, 802, 818], [20385, 21343, 21920, 22358], 0.03, [45252, 47376, 48653, Infinity]],
  NL: [[936, 974, 997, 842], [22447, 23390, 23928, 24191], 0.16],
  NS: [[300, 300, 300, 300], [15000, 15000, 15000, 15000], 0.05],
  PE: [[350, 350, 350, 350], [20750, 21500, 22650, 23000], 0.05],
};

const positive = (value) => Math.max(0, value);
// Round each printed tax line to cents; avoid binary half-cent under-rounding.
const cents = (value) => Math.round(value * 100 + 1e-8) / 100;

function basicPersonalAmount(region, index, netIncome, maximum, phaseOut) {
  if (region === 'MB' && index >= 2) {
    return cents(maximum * (1 - Math.min(1, positive(netIncome - 200000) / 200000)));
  }
  if (region === 'NS' && index < 2) {
    return cents(maximum - Math.min(3000, positive(netIncome - 25000) * 0.06));
  }
  if (region === 'YT') {
    const { start, end, floor } = phaseOut;
    return cents(maximum - (maximum - floor) * Math.min(1, positive(netIncome - start) / (end - start)));
  }
  return maximum;
}

function ontarioHealthPremium(income) {
  return cents(
    Math.min(300, positive(income - 20000) * 0.06)
    + Math.min(150, positive(income - 36000) * 0.06)
    + Math.min(150, positive(income - 48000) * 0.25)
    + Math.min(150, positive(income - 72000) * 0.25)
    + Math.min(150, positive(income - 200000) * 0.25)
  );
}

function grossTax(income, brackets, bases) {
  const index = brackets.findIndex(({ upTo }) => income <= (upTo ?? Infinity));
  if (index >= 0 && bases?.length === brackets.length) {
    const lower = index === 0 ? 0 : brackets[index - 1].upTo;
    // The caller supplies the brackets. Do not mix printed bases with a
    // different schedule, such as a bracket passed for a different year.
    if (Math.abs(bases[index] - calculateBracketTax(lower, brackets)) <= 0.02) {
      return cents(bases[index] + cents((income - lower) * brackets[index].rate));
    }
  }
  const schedule = brackets[brackets.length - 1].upTo == null
    ? [...brackets.slice(0, -1), { ...brackets[brackets.length - 1], upTo: Infinity }]
    : brackets;
  return cents(calculateBracketTax(income, schedule));
}

function validBrackets(brackets) {
  return Array.isArray(brackets) && brackets.length > 0
    && brackets.every((bracket, index) => {
      if (!Number.isFinite(bracket?.rate) || bracket.rate < 0 || bracket.rate > 1) return false;
      const { upTo } = bracket;
      if (index === brackets.length - 1) return upTo === Infinity || upTo === null;
      return Number.isFinite(upTo) && upTo > (index === 0 ? 0 : brackets[index - 1].upTo);
    });
}

/**
 * Resident individual annual tax before refundable credits or withholding.
 * Pension and EI credits are eligible contribution amounts, not tax dollars;
 * dividends are cash before the T5 gross-up, and all monetary inputs are CAD.
 * The annual configuration supplies params.personalAmountMax. For Yukon,
 * params.phaseOut is the federal { start, end, floor } and employmentCap
 * is the federal Canada employment amount cap.
 */
export function calculateRegionalTax({
  year,
  region,
  brackets,
  params,
  netIncome,
  taxableIncome,
  employmentIncome = 0,
  eligibleDividends = 0,
  ineligibleDividends = 0,
  pensionCredit = 0,
  eiCredit = 0,
  medicalExpenses = 0,
  maritalStatus = '',
}) {
  const index = yearIndex[year];
  if (!Object.hasOwn(yearIndex, year) || !Object.hasOwn(creditRates, region)) {
    throw new RangeError(`Unsupported regional tax calculation: ${region} ${year}`);
  }
  if (!validBrackets(brackets)) {
    throw new TypeError('A complete annual regional bracket schedule is required');
  }
  if (![netIncome, taxableIncome, employmentIncome, eligibleDividends, ineligibleDividends,
    pensionCredit, eiCredit, medicalExpenses].every(Number.isFinite)) {
    throw new TypeError('Regional tax amounts must be finite annual CAD values');
  }
  const { personalAmountMax, phaseOut, employmentCap } = params ?? {};
  if (!Number.isFinite(personalAmountMax) || personalAmountMax < 0) {
    throw new TypeError('The annual regional basic personal amount is required');
  }
  if (region === 'YT' && (
    ![phaseOut?.start, phaseOut?.end, phaseOut?.floor, employmentCap].every(Number.isFinite)
    || phaseOut.end <= phaseOut.start || phaseOut.floor < 0
    || phaseOut.floor > personalAmountMax || employmentCap < 0
  )) {
    throw new TypeError('Yukon requires annual federal personal and employment amount parameters');
  }
  // The unselected UI state estimates a single filer; married/separated
  // eligibility cannot be determined without the other person's income.
  const status = String(maritalStatus ?? '').trim().toLowerCase();
  const single = ['', 'single', 'divorced', 'widowed'].includes(status);
  const income = positive(taxableIncome);
  const gross = grossTax(income, brackets, printedBases[region][index]);
  const personalAmount = basicPersonalAmount(region, index, netIncome, personalAmountMax, phaseOut);
  const creditRate = creditRates[region][index];
  const medicalThreshold = Math.min(medicalCeilings[region][index], cents(positive(netIncome) * 0.03));
  const medicalAmount = cents(positive(medicalExpenses - medicalThreshold));
  const employmentAmount = region === 'YT'
    ? Math.min(positive(employmentIncome), employmentCap)
    : 0;
  const manitobaFamilyAmount = region === 'MB' ? positive(2065 - cents(positive(netIncome) * 0.09)) : 0;
  const creditAmount = personalAmount + employmentAmount + positive(pensionCredit)
    + positive(eiCredit) + medicalAmount + manitobaFamilyAmount;
  const calculatedCredits = cents(creditAmount * creditRate);
  const credits = Math.min(gross, calculatedCredits);
  const base = cents(positive(gross - credits));
  const calculatedDividendCredit = cents(
    cents(cents(positive(eligibleDividends) * 1.38) * eligibleDividendRates[region])
    + cents(cents(positive(ineligibleDividends) * 1.15) * ineligibleDividendRates[region][index])
  );
  let dividendCredit = 0;
  let supplementalCredit = 0;
  let surtaxTier1 = 0;
  let surtaxTier2 = 0;
  let healthPremium = 0;
  let taxReduction = 0;
  let liftCredit = 0;
  let tax = base;

  if (region === 'ON') {
    const { basicReduction, surtax: [first, second] } = ontario[index];
    surtaxTier1 = cents(positive(base - first) * 0.20);
    surtaxTier2 = cents(positive(base - second) * 0.36);
    tax = cents(tax + surtaxTier1 + surtaxTier2);
    dividendCredit = Math.min(tax, calculatedDividendCredit);
    tax = cents(tax - dividendCredit);
    taxReduction = cents(Math.min(tax, positive(basicReduction * 2 - tax)));
    tax = cents(tax - taxReduction);
    if (single) {
      const liftMaximum = Math.min(875, cents(positive(employmentIncome) * 0.0505));
      const incomeReduction = cents(positive(netIncome - 32500) * 0.05);
      liftCredit = cents(Math.min(tax, positive(liftMaximum - incomeReduction)));
      tax = cents(tax - liftCredit);
    }
    healthPremium = ontarioHealthPremium(income);
  } else {
    dividendCredit = Math.min(tax, calculatedDividendCredit);
    tax = cents(tax - dividendCredit);

    if (region === 'AB' && index >= 2) {
      const baseCredit = index === 2 ? 4800 : 4896;
      supplementalCredit = Math.min(tax, cents(positive(calculatedCredits - baseCredit) * 0.25));
      tax = cents(tax - supplementalCredit);
    }

    if (region === 'PE' && index === 0) {
      surtaxTier1 = cents(positive(tax - 12500) * 0.10);
      tax = cents(tax + surtaxTier1);
    }

    if (Object.hasOwn(lowIncomeReduction, region) && (single || region === 'BC')) {
      const [maximum, threshold, rate, cutoff] = lowIncomeReduction[region];
      if (!cutoff || netIncome < cutoff[index]) {
        const reduction = positive(maximum[index] - cents(positive(netIncome - threshold[index]) * rate));
        taxReduction = Math.min(tax, cents(reduction));
        tax = cents(tax - taxReduction);
      }
    }
  }

  return {
    tax: cents(tax + healthPremium), gross, credits, calculatedCredits, base, creditRate, creditAmount,
    personalAmount, employmentAmount, manitobaFamilyAmount, medicalThreshold, medicalAmount,
    dividendCredit, calculatedDividendCredit, supplementalCredit,
    surtaxTier1, surtaxTier2, healthPremium, taxReduction, liftCredit,
  };
}
