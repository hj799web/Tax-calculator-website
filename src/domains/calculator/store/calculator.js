import { defineStore, storeToRefs } from "pinia";
import { ref, computed } from "vue";
import { useSalaryStore } from '@/domains/calculator/store/salary.js'
import { useYearStore } from '@/domains/calculator/store/year.js'
import { useConfigStore } from "@/domains/calculator/store/config.js";
import { createValidatedAction } from '@/utils/storeActionWrapper.js';
import { useI18n } from '@/i18n';
import {
  calculateBracketTax,
  calculateDividendTaxCredit,
  calculateEffectiveBPA,
  calculateQuebecAbatement,
  calculateEiPremiumYearAware,
  calculateCppContributions,
  calculateQppContributions,
  calculateQpipContributionYearAware,
  computeFederalBPAForIncome,
  computeMedicalExpensesThreshold,
} from '../utils/taxCalculations.js';
import {
  TAX_PARAMS_BY_YEAR,
  getTaxParams,
  getProvincialBrackets,
  getContributionsForProvince,
  getSpendingSource,
  deriveSharesFromBudgetCategories,
} from "../constants/taxData.js";

let didBpaSanityCheck = false;

const warnOnce = (() => {
  const seen = new Set();
  return (key, message, meta) => {
    if (process.env.NODE_ENV !== 'production' && !seen.has(key)) {
      seen.add(key);
      console.warn(message, meta || '');
    }
  };
})();

const safeNumber = (value) => (Number.isFinite(value) ? value : 0);

// Province name to code mapping
const provinceCodeMap = {
  'Alberta': 'AB',
  'British Columbia': 'BC',
  'Manitoba': 'MB',
  'New Brunswick': 'NB',
  'Newfoundland and Labrador': 'NL',
  'Nova Scotia': 'NS',
  'Ontario': 'ON',
  'Prince Edward Island': 'PE',
  'Quebec': 'QC',
  'Saskatchewan': 'SK',
  'Northwest Territories': 'NT',
  'Nunavut': 'NU',
  'Yukon': 'YT'
};

export const useCalculatorStore = defineStore('calculator', () => {

  const {
      periodMultiplier
    } = storeToRefs(useSalaryStore())

  const {
    selectedAllocationCategories,
    sortOrder
  } = storeToRefs(useConfigStore())
  
  const yearStore = useYearStore();
  const { t } = useI18n();
  
  const translate = (key, fallback = '', params) => {
    const value = t(key, params)
    return value === key ? fallback : value
  }

  const selectedRegion = ref('')
  const income = ref(undefined)
  const selfEmploymentIncome = ref(undefined)
  const capitalGainsBeforeJune25 = ref(undefined)
  const capitalGainsAfterJune25 = ref(undefined)
  const eligibleDividends = ref(undefined)
  const ineligibleDividends = ref(undefined)
  const otherIncome = ref(undefined)
  const rrspDeduction = ref(undefined)
  const medicalExpenses = ref(undefined)
  const maritalStatus = ref('')
  const numberOfDependents = ref(undefined)
  const numberOfChildrenUnder18 = ref(undefined)
  const numberOfDependentsWithDisabilities = ref(undefined)

  const federalDividendTaxCredit = computed(() => {
    return calculateDividendTaxCredit(
      grossedUpEligibleDividends.value,
      grossedUpIneligibleDividends.value
    );
  });

  const regularIncome = computed(() =>
    (income.value || 0) +
    (selfEmploymentIncome.value || 0) +
    (otherIncome.value || 0)
  );

  const totalCapitalGains = computed(() =>
    (capitalGainsBeforeJune25.value || 0) + (capitalGainsAfterJune25.value || 0)
  );

  const grossedUpEligibleDividends = computed(() =>
    (eligibleDividends.value || 0) * 1.38
  );
  const grossedUpIneligibleDividends = computed(() =>
    (ineligibleDividends.value || 0) * 1.15
  );

  const taxableCapitalGains = computed(() => 0.5 * totalCapitalGains.value);

  const annualRegularIncome = computed(() => regularIncome.value * periodMultiplier.value);
  const annualTaxableCapitalGains = computed(() => taxableCapitalGains.value * periodMultiplier.value);
  const annualRrspDeduction = computed(() => (rrspDeduction.value || 0) * periodMultiplier.value);

  const currentTaxParams = computed(() => getTaxParams(yearStore.selectedTaxYear));
  if (process.env.NODE_ENV !== 'production' && !didBpaSanityCheck) {
    didBpaSanityCheck = true;
    Object.keys(TAX_PARAMS_BY_YEAR).forEach((yearKey) => {
      const params = TAX_PARAMS_BY_YEAR[yearKey];
      if (!params || !params.bpaPhaseOut) {
        warnOnce(`bpa-missing-${yearKey}`, `Missing BPA phase-out params for ${yearKey}`);
        return;
      }
      const base = params.federalBasicPersonalAmount;
      const { start, end } = params.bpaPhaseOut;
      const samples = [0, start, (start + end) / 2, end + 1000].filter(Number.isFinite);
      samples.forEach((income) => {
        const val = computeFederalBPAForIncome(base, params.bpaPhaseOut, income);
        if (!Number.isFinite(val)) {
          warnOnce(`bpa-nan-${yearKey}`, `BPA calculation produced NaN for ${yearKey}`, { income, val });
        }
      });
    });
  }

  const currentFederalTaxBrackets = computed(() => currentTaxParams.value.federalBrackets);

  const currentFederalBasicPersonalAmount = computed(() => currentTaxParams.value.federalBasicPersonalAmount);

  const currentProvincialBasicPersonalAmounts = computed(() => currentTaxParams.value.provincialBasicPersonalAmounts);

  // Provincial BPA (no marital status adjustment)
  const effectiveProvincialBPA = computed(() => {
    if (!selectedRegion.value) return 0;
    const provinceCode = provinceCodeMap[selectedRegion.value];
    if (!provinceCode) return 0;
    const basePA = currentProvincialBasicPersonalAmounts.value[provinceCode] || 0;
    return calculateEffectiveBPA(basePA);
  });

  // Full Fed Taxable
  const totalFederalTaxableIncome = computed(() => {
    let base = annualRegularIncome.value +
      annualTaxableCapitalGains.value +
      (grossedUpEligibleDividends.value * periodMultiplier.value) +
      (grossedUpIneligibleDividends.value * periodMultiplier.value);
    base -= annualRrspDeduction.value;
    return Math.max(0, base);
  });

  // Get current year tax credits
  const currentTaxCredits = computed(() => currentTaxParams.value.credits || {});

  // Federal BPA with phase-out for high income
  const federalBpaCreditAnnual = computed(() => {
    const baseEnhanced = currentFederalBasicPersonalAmount.value;
    const phaseOut = currentTaxParams.value?.bpaPhaseOut;
    const incomeForPhase = totalFederalTaxableIncome.value; // proxy; ideally net income
    const bpa = computeFederalBPAForIncome(baseEnhanced, phaseOut, incomeForPhase);
    if (!Number.isFinite(bpa)) {
      warnOnce('bpa-credit-nan', 'BPA credit computed NaN; defaulting to 0', { bpa, phaseOut });
      return 0;
    }
    return bpa * 0.15; // Apply at lowest federal rate
  });

  // Canada Employment Amount credit (non-refundable) for employment income
  const ceaCreditAnnual = computed(() => {
    const cea = currentTaxCredits.value.employmentAmount || 0;
    return (annualRegularIncome.value > 0) ? cea * 0.15 : 0;
  });

  // Dividend credit already computed as a tax credit amount
  const federalDividendTaxCreditAnnual = computed(() => federalDividendTaxCredit.value * periodMultiplier.value);

  // Basic federal tax before credits
  const basicFederalTaxBeforeCreditsAnnual = computed(() => {
    return calculateBracketTax(totalFederalTaxableIncome.value, currentFederalTaxBrackets.value);
  });

  // Basic federal tax after credits
  const basicFederalTaxAfterCreditsAnnual = computed(() => {
    const credits = safeNumber(federalBpaCreditAnnual.value)
      + safeNumber(ceaCreditAnnual.value)
      + safeNumber(federalDividendTaxCreditAnnual.value)
      + safeNumber(medicalExpensesCreditAnnual.value);
    return Math.max(basicFederalTaxBeforeCreditsAnnual.value - credits, 0);
  });

  // Fed Tax (with Quebec abatement applied after credits)
  const netFederalTaxAnnual = computed(() => {
    let tax = basicFederalTaxAfterCreditsAnnual.value;
    if (selectedRegion.value === 'Quebec') {
      tax -= calculateQuebecAbatement(tax); // 16.5% of basic federal tax after credits
    }
    return Math.max(tax, 0);
  });

  // Provincial
  const netProvincialTaxAnnual = computed(() => {
    if (!selectedRegion.value || totalFederalTaxableIncome.value <= 0) return 0;
    const provinceCode = provinceCodeMap[selectedRegion.value];
    if (!provinceCode) return 0;
    const brackets = getProvincialBrackets(yearStore.selectedTaxYear, provinceCode);
    if (!brackets) return 0;
    let provTaxable = totalFederalTaxableIncome.value - effectiveProvincialBPA.value;
    provTaxable = Math.max(provTaxable, 0);
    let provTax = calculateBracketTax(provTaxable, brackets);
    return Math.max(provTax, 0);
  });

  // CPP/QPP (year-aware)
  const pensionPlanContributionAnnual = computed(() => {
    if (!selectedRegion.value) return 0;
    const baseIncome = annualRegularIncome.value;
    const isSelfEmployed = (selfEmploymentIncome.value || 0) > 0;
    const provinceCode = provinceCodeMap[selectedRegion.value];
    const contrib = getContributionsForProvince(yearStore.selectedTaxYear, provinceCode);
    const isQc = provinceCode === 'QC';
    return isQc
      ? calculateQppContributions(baseIncome, isSelfEmployed, contrib)
      : calculateCppContributions(baseIncome, isSelfEmployed, contrib);
  });

  // EI (year-aware)
  const eiPremiumAnnual = computed(() => {
    if (!selectedRegion.value) return 0;
    const provinceCode = provinceCodeMap[selectedRegion.value];
    const contrib = getContributionsForProvince(yearStore.selectedTaxYear, provinceCode);
    // Prefer explicit EI params; fallback to province code
    return calculateEiPremiumYearAware(annualRegularIncome.value, contrib.ei || provinceCode, yearStore.selectedTaxYear);
  });

  // QPIP (Quebec only, year-aware)
  const qpipContributionAnnual = computed(() => {
    if (selectedRegion.value === 'Quebec') {
      const contrib = getContributionsForProvince(yearStore.selectedTaxYear, 'QC');
      return calculateQpipContributionYearAware(annualRegularIncome.value, contrib.qpip || yearStore.selectedTaxYear);
    }
    return 0;
  });

  // Medical expenses credit (non-refundable)
  const medicalExpensesCreditAnnual = computed(() => {
    const fixed = currentTaxCredits.value.medicalExpensesThreshold || 0;
    const threshold = computeMedicalExpensesThreshold(totalFederalTaxableIncome.value, fixed);
    const claimed = Math.max(((medicalExpenses.value || 0) * periodMultiplier.value) - threshold, 0);
    return claimed * 0.15;
  });

  // UI gating for Digital News Subscription Credit (allowed only up to 2024)
  const digitalNewsAllowed = computed(() => Number(yearStore.selectedTaxYear) <= 2024);

  // Net Income
  const netIncomeAfterCreditsAnnual = computed(() => {
    const totalTax = netFederalTaxAnnual.value + netProvincialTaxAnnual.value
      + pensionPlanContributionAnnual.value + eiPremiumAnnual.value + qpipContributionAnnual.value;
    // For net, approximate using the sum of actual (non-grossed) dividends + half CG + T4.
    const totalGrossAnnual =
      annualRegularIncome.value +
      annualTaxableCapitalGains.value +
      (eligibleDividends.value || 0) * periodMultiplier.value +
      (ineligibleDividends.value || 0) * periodMultiplier.value;
    const net = totalGrossAnnual - totalTax;
    return Math.max(net, 0);
  });

  // Per-period
  const netFederalTaxPerPeriod = computed(() => netFederalTaxAnnual.value / periodMultiplier.value);
  const netProvincialTaxPerPeriod = computed(() => netProvincialTaxAnnual.value / periodMultiplier.value);
  const pensionPlanContributionPerPeriod = computed(() =>
    pensionPlanContributionAnnual.value / periodMultiplier.value
  );
  const eiPremiumPerPeriod = computed(() => eiPremiumAnnual.value / periodMultiplier.value);
  const qpipContributionPerPeriod = computed(() => qpipContributionAnnual.value / periodMultiplier.value);
  const netIncomeAfterCreditsPerPeriod = computed(() =>
    netIncomeAfterCreditsAnnual.value / periodMultiplier.value
  );

  const totalTaxPerPeriod = computed(() =>
    netFederalTaxPerPeriod.value +
    netProvincialTaxPerPeriod.value +
    pensionPlanContributionPerPeriod.value +
    eiPremiumPerPeriod.value +
    qpipContributionPerPeriod.value
  );

  // % breakdown
  const baseForPercent = computed(() => {
    return (
      annualRegularIncome.value +
      annualTaxableCapitalGains.value +
      (eligibleDividends.value || 0) * periodMultiplier.value +
      (ineligibleDividends.value || 0) * periodMultiplier.value
    );
  });
  const federalTaxPercentage = computed(() => {
    if (baseForPercent.value <= 0) return '0.0';
    return ((netFederalTaxAnnual.value / baseForPercent.value) * 100).toFixed(1);
  });
  const provincialTaxPercentage = computed(() => {
    if (baseForPercent.value <= 0) return '0.0';
    return ((netProvincialTaxAnnual.value / baseForPercent.value) * 100).toFixed(1);
  });
  const cppTaxPercentage = computed(() => {
    if (baseForPercent.value <= 0) return '0.0';
    return ((pensionPlanContributionAnnual.value / baseForPercent.value) * 100).toFixed(1);
  });
  const eiTaxPercentage = computed(() => {
    if (baseForPercent.value <= 0) return '0.0';
    return ((eiPremiumAnnual.value / baseForPercent.value) * 100).toFixed(1);
  });
  const qpipTaxPercentage = computed(() => {
    if (baseForPercent.value <= 0) return '0.0';
    return ((qpipContributionAnnual.value / baseForPercent.value) * 100).toFixed(1);
  });

  // Spending source & derived shares (federal-only allocation)
  const spendingSource = computed(() => getSpendingSource(yearStore.budgetYear));
  // #region agent log
  fetch('http://127.0.0.1:7242/ingest/1d73881a-9f48-4af5-97ad-c0b517162459',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({sessionId:'debug-session',runId:'prefix',hypothesisId:'H3',location:'calculator.js:spendingSource',message:'spending source selected',data:{budgetYear:yearStore.budgetYear,categoryKeys:(spendingSource?.value?.categories||[]).map(c=>c.key).slice(0,5)},timestamp:Date.now()})}).catch(()=>{});
  // #endregion
  const spendingShares = computed(() => deriveSharesFromBudgetCategories(spendingSource.value.categories));

  // Compute federal allocation using derived shares (net federal tax only)
  const federalBudgetData = computed(() => {
    const shares = spendingShares.value;
    const categories = spendingSource.value.categories || [];
    if (!Object.keys(shares).length || netFederalTaxPerPeriod.value === 0) {
      return categories.map((cat) => ({
        category: cat.name,
        categoryKey: cat.key,
        amount: 0,
      }));
    }
    return categories.map((cat) => ({
      category: cat.name,
      categoryKey: cat.key,
      amount: netFederalTaxPerPeriod.value * (shares[cat.key] || 0),
    }));
  });

  const filteredBudgetData = computed(() => {
    if (!selectedAllocationCategories.value.length) {
      return federalBudgetData.value;
    }
    return federalBudgetData.value.filter(item =>
      selectedAllocationCategories.value.includes(item.category)
    );
  });

  // Sorted for "Budget Categories" display
  const sortedBudgetData = computed(() => {
    const data = [...filteredBudgetData.value];
    data.sort((a, b) => {
      return sortOrder.value === 'asc' ? a.amount - b.amount : b.amount - a.amount;
    });
    const categories = spendingSource.value.categories || [];
    return data.map((item, index) => ({
      ...item,
      ...categories.find((c) => c.key === item.categoryKey),
      uniqueId: `${item.categoryKey || item.category}-${index}`,
    }));
  });

  // Helper function to get translated category name
  const getTranslatedCategoryName = (categoryId, year) => {
    const categoryKey = `budgetCategories.y${year}.${getCategoryKeyById(categoryId)}.name`;
    return translate(categoryKey, getCategoryNameById(categoryId));
  };

  // Helper function to get category key by ID
  const getCategoryKeyById = (id) => {
    const categories = spendingSource.value.categories || [];
    const found = categories.find((c) => c.id === id);
    return found ? found.key : 'unknown';
  };

  // Helper function to get original category name by ID
  const getCategoryNameById = (id) => {
    const categories = spendingSource.value.categories || [];
    const category = categories.find(cat => cat.id === id);
    return category ? category.name : 'Unknown Category';
  };

  const sortedBudgetCategories = computed(() => {
    const categories = (spendingSource.value.categories || []).map(cat => ({ ...cat }));
    const year = '2025'; // display mapping; fiscal is fixed
    
    categories.forEach(cat => {
      const share = spendingShares.value[cat.key] || 0;
      const allocated = netFederalTaxPerPeriod.value * share;
      cat.allocatedAmount = allocated || 0;
      cat.percentage = netFederalTaxPerPeriod.value
        ? (allocated / netFederalTaxPerPeriod.value) * 100
        : 0;
      // Replace the name with translated version
      cat.name = getTranslatedCategoryName(cat.id, year);
    });
    
    return categories.sort((a, b) =>
      sortOrder.value === 'asc'
        ? a.allocatedAmount - b.allocatedAmount
        : b.allocatedAmount - a.allocatedAmount
    );
  });

  // Validated actions
  const actions = {
    setIncome: createValidatedAction('calculator', 'income', function(value) {
      income.value = value;
    }),

    setSelectedRegion: createValidatedAction('calculator', 'selectedRegion', function(region) {
      selectedRegion.value = region;
    }),

    setSelfEmploymentIncome: createValidatedAction('calculator', 'selfEmploymentIncome', function(value) {
      selfEmploymentIncome.value = value;
    }),

    setCapitalGainsBeforeJune25: createValidatedAction('calculator', 'capitalGainsBeforeJune25', function(value) {
      capitalGainsBeforeJune25.value = value;
    }),

    setCapitalGainsAfterJune25: createValidatedAction('calculator', 'capitalGainsAfterJune25', function(value) {
      capitalGainsAfterJune25.value = value;
    }),

    setEligibleDividends: createValidatedAction('calculator', 'eligibleDividends', function(value) {
      eligibleDividends.value = value;
    }),

    setIneligibleDividends: createValidatedAction('calculator', 'ineligibleDividends', function(value) {
      ineligibleDividends.value = value;
    }),

    setOtherIncome: createValidatedAction('calculator', 'otherIncome', function(value) {
      otherIncome.value = value;
    }),

    setRrspDeduction: createValidatedAction('calculator', 'rrspDeduction', function(value) {
      rrspDeduction.value = value;
    }),

    setMedicalExpenses: createValidatedAction('calculator', 'medicalExpenses', function(value) {
      medicalExpenses.value = value;
    }),

    setMaritalStatus: createValidatedAction('calculator', 'maritalStatus', function(status) {
      maritalStatus.value = status;
    }),

    setNumberOfDependents: createValidatedAction('calculator', 'numberOfDependents', function(value) {
      numberOfDependents.value = value;
    }),

    setNumberOfChildrenUnder18: createValidatedAction('calculator', 'numberOfChildrenUnder18', function(value) {
      numberOfChildrenUnder18.value = value;
    }),

    setNumberOfDependentsWithDisabilities: createValidatedAction('calculator', 'numberOfDependentsWithDisabilities', function(value) {
      numberOfDependentsWithDisabilities.value = value;
    }),

    // Reset all calculator data
    resetCalculator: function() {
      selectedRegion.value = '';
      income.value = undefined;
      selfEmploymentIncome.value = undefined;
      capitalGainsBeforeJune25.value = undefined;
      capitalGainsAfterJune25.value = undefined;
      eligibleDividends.value = undefined;
      ineligibleDividends.value = undefined;
      otherIncome.value = undefined;
      rrspDeduction.value = undefined;
      maritalStatus.value = '';
      numberOfDependents.value = undefined;
      numberOfChildrenUnder18.value = undefined;
      numberOfDependentsWithDisabilities.value = undefined;
    }
  };

  return {
    // State
    selectedRegion,
    income,
    selfEmploymentIncome,
    capitalGainsBeforeJune25,
    capitalGainsAfterJune25,
    eligibleDividends,
    ineligibleDividends,
    otherIncome,
    rrspDeduction,
    maritalStatus,
    numberOfDependents,
    numberOfChildrenUnder18,
    numberOfDependentsWithDisabilities,
    
    // Computed values
    regularIncome,
    totalCapitalGains,
    grossedUpEligibleDividends,
    grossedUpIneligibleDividends,
    netFederalTaxAnnual,
    netFederalTaxPerPeriod,
    federalTaxPercentage,
    netProvincialTaxPerPeriod,
    provincialTaxPercentage,
    pensionPlanContributionPerPeriod,
    cppTaxPercentage,
    eiPremiumPerPeriod,
    eiTaxPercentage,
    qpipContributionPerPeriod,
    qpipTaxPercentage,
    totalTaxPerPeriod,
    netIncomeAfterCreditsPerPeriod,
    federalBudgetData,
    sortedBudgetData,
    sortedBudgetCategories,
    medicalExpensesCreditAnnual,
    digitalNewsAllowed,
    
    // Actions
    ...actions
  }
})