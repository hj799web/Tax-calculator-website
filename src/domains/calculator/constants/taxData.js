export { TAX_PARAMS_BY_YEAR, getTaxParams, getProvincialBrackets, getContributionsForProvince } from './annualParameters.js';

// Salary options for different payment periods
export const salaryOptions = [
  { label: 'Annual', value: 'Annual', periodMultiplier: 1 },
  { label: 'Monthly', value: 'Monthly', periodMultiplier: 12 },
  { label: 'Bi-weekly', value: 'Bi-weekly', periodMultiplier: 26 },
  { label: 'Weekly', value: 'Weekly', periodMultiplier: 52 },
  { label: 'Daily', value: 'Daily', periodMultiplier: 260 },
  { label: 'Hourly', value: 'Hourly', periodMultiplier: 2080 },
]

// Region options
export const regions = [
  'Alberta',
  'British Columbia',
  'Manitoba',
  'New Brunswick',
  'Newfoundland and Labrador',
  'Nova Scotia',
  'Ontario',
  'Prince Edward Island',
  'Quebec',
  'Saskatchewan',
  'Northwest Territories',
  'Nunavut',
  'Yukon',
]

// Allocation categories for budget visualization
export const allocationCategories = [
  { label: 'Healthcare', value: 'Healthcare' },
  { label: 'Support for Seniors', value: 'Support for Seniors' },
  { label: 'Children and Families', value: 'Children and Families' },
  {
    label: 'Indigenous Services and Reconciliation',
    value: 'Indigenous Services and Reconciliation',
  },
  {
    label: 'Employment Insurance and Other Benefits',
    value: 'Employment Insurance and Other Benefits',
  },
  { label: 'Defense and Public Safety', value: 'Defense and Public Safety' },
  { label: 'Debt Servicing & Public Debt Charges', value: 'Debt Servicing & Public Debt Charges' },
  { label: 'Other Government Operations', value: 'Other Government Operations' },
  { label: 'International Financial Commitments', value: 'International Financial Commitments' },
  { label: 'Loans, Investments, and Advances', value: 'Loans, Investments, and Advances' },
]

// Budget Categories
export const budgetCategories2022 = [
  {
    id: 1,
    key: 'healthcare',
    name: 'Healthcare (Canada Health Transfer)',
    amount: 58200000000,
    description: 'Funding for healthcare systems across Canada, including medical and technical aid, healthcare professionals training, and public health initiatives.'
  },
  {
    id: 2,
    key: 'childrenAndFamilies',
    name: 'Children and Families',
    amount: 26900000000,
    description: 'Support for families with children, including the Canada Child Benefit (CCB), childcare initiatives, and family support programs.'
  },
  {
    id: 3,
    key: 'indigenousServices',
    name: 'Indigenous Services',
    amount: 39800000000,
    description: 'Funding for Indigenous communities, including healthcare, education, infrastructure, and community development.'
  },
  {
    id: 4,
    key: 'employmentInsuranceAndBenefits',
    name: 'Employment Insurance and Benefits',
    amount: 35600000000,
    description: 'Employment insurance benefits and related employment programs.'
  },
  {
    id: 5,
    key: 'supportForSeniors',
    name: 'Support for Seniors',
    amount: 69100000000,
    description: 'Old Age Security, Guaranteed Income Supplement, and other senior support programs.'
  },
  {
    id: 6,
    key: 'defense',
    name: 'Defense',
    amount: 36400000000,
    description: 'National defense spending, including military procurement, operations, and personnel costs.'
  },
  {
    id: 7,
    key: 'publicSafetyAndEmergencyPreparedness',
    name: 'Public Safety and Emergency Preparedness',
    amount: 11600000000,
    description: 'Funding for police, border security, corrections, and emergency management.'
  },
  {
    id: 8,
    key: 'internationalAffairsAndDevelopment',
    name: 'International Affairs and Development',
    amount: 9800000000,
    description: 'International aid, diplomacy, and global development initiatives.'
  },
  {
    id: 9,
    key: 'publicDebtCharges',
    name: 'Public Debt Charges',
    amount: 42700000000,
    description: 'Interest payments on the federal debt.'
  },
  {
    id: 10,
    key: 'loansInvestmentsAndAdvances',
    name: 'Loans, Investments, and Advances',
    amount: 10000000000,
    description: 'Government loans, investments, and financial advances.'
  },
  {
    id: 11,
    key: 'otherGovernmentOperations',
    name: 'Other Government Operations',
    amount: 242000000000,
    description: 'Various government operations including General Public Services ($40B), Social Protection Programs ($30B), Economic Affairs ($12B), and other departments and agencies.'
  }
];

// For backward compatibility
export const budgetCategories = budgetCategories2022;

// Budget Categories for 2024
export const budgetCategories2024 = [
  {
    id: 1,
    key: 'healthcareCanadaHealthTransfer',
    name: 'Healthcare (Canada Health Transfer)',
    amount: 50400000000,
    description: 'The federal government supports provincial and territorial healthcare systems through the Canada Health Transfer (CHT). This funding assists in delivering universal healthcare, including hospitals, healthcare professionals, and public health initiatives. Healthcare expenditures represent approximately 10% of total federal spending.'
  },
  {
    id: 2,
    key: 'supportForSeniors',
    name: 'Support for Seniors',
    amount: 76000000000,
    description: 'This allocation funds programs like Old Age Security (OAS) and the Guaranteed Income Supplement (GIS), providing basic income support to seniors. Driven by Canada\'s aging population, these programs account for around 14% of total federal spending.'
  },
  {
    id: 3,
    key: 'childrenAndFamilies',
    name: 'Children and Families',
    amount: 26300000000,
    description: 'The Canada Child Benefit (CCB) offers income support to low- and middle-income families to assist with child-rearing costs. This initiative plays a crucial role in reducing child poverty and constitutes about 6% of federal spending.'
  },
  {
    id: 4,
    key: 'indigenousServicesAndReconciliation',
    name: 'Indigenous Services and Reconciliation',
    amount: 35500000000,
    description: 'This funding supports Indigenous communities through initiatives in healthcare, education, infrastructure, and reconciliation efforts, including land claim settlements. Indigenous services represent around 7% of the total federal budget.'
  },
  {
    id: 5,
    key: 'employmentInsuranceAndOtherBenefits',
    name: 'Employment Insurance and Other Benefits',
    amount: 23100000000,
    description: 'Funding for Employment Insurance (EI) provides income support to temporarily unemployed workers, new parents, and seasonal employees. This category also includes retraining and skill development programs, making up around 5% of federal spending.'
  },
  {
    id: 6,
    key: 'defenseAndPublicSafety',
    name: 'Defense and Public Safety',
    amount: 32600000000,
    description: 'Expenditures cover the Canadian Armed Forces, military procurement (e.g., ships, aircraft), and public safety programs like border security and cybersecurity. This reflects Canada\'s defense commitments and represents about 6% of the total budget.'
  },
  {
    id: 7,
    key: 'debtServicingPublicDebtCharges',
    name: 'Debt Servicing (Public Debt Charges)',
    amount: 47300000000,
    description: 'Payments for interest on Canada\'s national debt, which totaled $1.173 trillion by the end of the fiscal year. Rising interest rates have increased debt servicing costs, accounting for around 9% of total spending.'
  },
  {
    id: 8,
    key: 'loansInvestmentsAndAdvances',
    name: 'Loans, Investments, and Advances',
    amount: 10000000000,
    description: 'This category encompasses various financial assistance programs including Student Loans ($24B total portfolio), Agriculture Loans ($162M), International Development and Loans ($53B total), Business and Innovation Loans ($600M), Defense Sector Loans ($1.45B), and Economic Development Loans.'
  },
  {
    id: 9,
    key: 'otherGovernmentOperations',
    name: 'Other Government Operations',
    amount: 140000000000,
    description: 'This category includes Transportation Infrastructure ($15B), Environmental Programs ($8B), Public Safety ($9B), Government Buildings ($7B), Research and Innovation ($10B), Digital Government ($5B), Federal Employee Salaries ($35B), Legal and Justice System ($5B), Indigenous Services Operations ($4B), Cultural Programs ($2B), Scientific R&D ($5B), and Diplomatic Representation ($5B).'
  }
];

// Base budget data for 2024 (in billions)
export const baseBudget2024Data = [
  { category: 'Healthcare (Canada Health Transfer)', amount: 50.4 },
  { category: 'Support for Seniors', amount: 76.0 },
  { category: 'Children and Families', amount: 26.3 },
  { category: 'Indigenous Services and Reconciliation', amount: 35.5 },
  { category: 'Employment Insurance and Other Benefits', amount: 23.1 },
  { category: 'Defense and Public Safety', amount: 32.6 },
  { category: 'Debt Servicing (Public Debt Charges)', amount: 47.3 },
  { category: 'Loans, Investments, and Advances', amount: 10.0 },
  { category: 'Other Government Operations', amount: 140.0 },
];

// Federal budget data for 2024 (in billions)
export const federalBudget2024Data = [
  { category: 'Economic Growth and Tax Policies', amount: 412.4 },
  { category: 'Housing and Affordability', amount: 121.418 },
  { category: 'Green Energy and Sustainability', amount: 8.407 },
  { category: 'Social Programs and Indigenous Communities', amount: 1.236 },
  { category: 'Defence and Public Safety', amount: 43.143 },
  { category: 'Public Debt and Fiscal Stability', amount: 58.3 },
  { category: 'Strategic Investments in Innovation', amount: 0.138 }
];

// Budget Categories for 2025-2026 (Total spending: ~$586B)
// Per $1,000 breakdown reflecting Budget 2025 priorities
export const budgetCategories2025 = [
  {
    id: 1,
    key: 'healthcare',
    name: 'Healthcare',
    amount: 55670000000, // ~95/$1,000
    description: 'Mainly Canada Health Transfer plus smaller health-tagged accords. Federal role is mostly financing, not delivery.'
  },
  {
    id: 2,
    key: 'supportForSeniors',
    name: 'Support for Seniors (OAS + GIS)',
    amount: 84970000000, // ~145/$1,000
    description: 'One of the largest single policy priorities. Fully automatic, demographically driven spending. Old Age Security and Guaranteed Income Supplement.'
  },
  {
    id: 3,
    key: 'childrenAndFamilies',
    name: 'Children & Families',
    amount: 32230000000, // ~55/$1,000
    description: 'Canada Child Benefit, school food program, and targeted affordability measures. Smaller than seniors, but more discretionary.'
  },
  {
    id: 4,
    key: 'indigenousServicesAndReconciliation',
    name: 'Indigenous Services & Reconciliation',
    amount: 29300000000, // ~50/$1,000
    description: 'Indigenous Services Canada, Crown-Indigenous Relations, water, housing, health, reconciliation commitments. One of the fastest-growing envelopes over the past decade.'
  },
  {
    id: 5,
    key: 'employmentInsuranceAndBenefits',
    name: 'Employment Insurance & Income-Related Benefits',
    amount: 35160000000, // ~60/$1,000
    description: 'EI benefits, labour-market supports, and disability benefit (newer, but still modest in size).'
  },
  {
    id: 6,
    key: 'defenseAndPublicSafety',
    name: 'Defence & Public Safety',
    amount: 46880000000, // ~80/$1,000
    description: 'National Defence, border services, RCMP, public safety. Rising sharply due to NATO commitments and geopolitics.'
  },
  {
    id: 7,
    key: 'publicDebtCharges',
    name: 'Public Debt Charges',
    amount: 55600000000, // ~95/$1,000 (~$55.6B in 2025–26)
    description: 'Interest on national debt. Not a "priority" in intent, but a hard constraint. Roughly on par with healthcare in fiscal weight.'
  },
  {
    id: 8,
    key: 'internationalCommitments',
    name: 'International Commitments & Foreign Aid',
    amount: 5860000000, // ~10/$1,000
    description: 'Foreign aid, international institutions, Ukraine-related support (partly elsewhere too).'
  },
  {
    id: 9,
    key: 'loansInvestmentsAdvances',
    name: 'Loans, Investments & Advances',
    amount: 11720000000, // ~20/$1,000
    description: 'Crown corporations, infrastructure financing, strategic industrial investments. Capital-heavy, politically framed as "investment".'
  },
  {
    id: 10,
    key: 'otherGovernmentOperations',
    name: 'Other Government Operations',
    amount: 228540000000, // ~390/$1,000
    description: 'Federal public service operations, infrastructure, housing (Maisons Canada), economic development, climate, transport, innovation. This is where real discretion and ideology live. ~40% of total spending.'
  }
];

export const DEFAULT_FISCAL_YEAR = '2025-26';

export function deriveSharesFromBudgetCategories(categories = []) {
  const total = categories.reduce((sum, cat) => sum + (cat?.amount || 0), 0);
  if (!total) return {};
  return categories.reduce((acc, cat) => {
    if (!cat || !cat.key) return acc;
    acc[cat.key] = (cat.amount || 0) / total;
    return acc;
  }, {});
}

export const SPENDING_SOURCES_BY_FY = {
  '2022-2023': { categories: budgetCategories, approx: false },
  '2023-2024': { categories: budgetCategories2024, approx: true },
  '2025-26': { categories: budgetCategories2025, approx: true },
};

export function getSpendingSource(fiscalYear = DEFAULT_FISCAL_YEAR) {
  return SPENDING_SOURCES_BY_FY[fiscalYear] || SPENDING_SOURCES_BY_FY[DEFAULT_FISCAL_YEAR];
}

export function assertSharesSumToOne(shares, tolerance = 1e-3) {
  const values = Object.values(shares || {});
  const total = values.reduce((a, b) => a + (Number(b) || 0), 0);
  if (Math.abs(total - 1) > tolerance) {
    throw new Error(`Spending shares must sum to 1.0, got ${total}`);
  }
}

export function assertBracketsMonotonic(brackets, label) {
  if (!Array.isArray(brackets) || brackets.length === 0) {
    throw new Error(`Missing brackets for ${label}`);
  }
  let lastUpTo = -Infinity;
  let lastRate = -Infinity;
  for (let i = 0; i < brackets.length; i++) {
    const b = brackets[i];
    if (typeof b.upTo !== 'number' || typeof b.rate !== 'number') {
      throw new Error(`Invalid bracket entry for ${label}`);
    }
    if (b.upTo <= lastUpTo) {
      throw new Error(`Bracket thresholds must increase for ${label}`);
    }
    if (b.rate < lastRate) {
      throw new Error(`Bracket rates must be non-decreasing for ${label}`);
    }
    if (i === brackets.length - 1 && b.upTo !== Infinity) {
      throw new Error(`Last bracket must have upTo Infinity for ${label}`);
    }
    if (b.upTo !== Infinity && (!Number.isInteger(b.upTo) || b.upTo <= 0)) {
      throw new Error(`Bracket thresholds must be positive integers for ${label}`);
    }
    lastUpTo = b.upTo;
    lastRate = b.rate;
  }
}

export function assertTaxParams(yearKey, params) {
  if (!params) throw new Error(`Missing tax params for year ${yearKey}`);
  assertBracketsMonotonic(params.federalBrackets, `federal ${yearKey}`);
  const provs = params.provincialBrackets || {};
  Object.keys(provs).forEach((code) => {
    assertBracketsMonotonic(provs[code], `provincial ${code} ${yearKey}`);
  });
}