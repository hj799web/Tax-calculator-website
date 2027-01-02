import { defineStore, storeToRefs } from "pinia";
import { ref, computed, reactive, watch } from "vue";
import { useSalaryStore } from '@/domains/calculator/store/salary.js'
import { useYearStore } from '@/domains/calculator/store/year.js'
import { useConfigStore } from "@/domains/calculator/store/config.js";
import { createValidatedAction } from '@/utils/storeActionWrapper.js';
import { validateStoreAction } from '@/utils/storeValidation.js';
import { useI18n } from '@/i18n';
import {
  getTaxParams,
  getProvincialBrackets,
  getContributionsForProvince,
  getSpendingSource,
  deriveSharesFromBudgetCategories,
} from "../constants/taxData.js";

import { calculateAnnualIncome } from '../utils/annualIncome.js';
import { calculateFederalTax, calculateQuebecTax, resolveQuebecMedicalSpouseStatus } from '../utils/federalQuebecTax.js';
import { calculateRegionalTax } from '../utils/regionalTax.js';
import { parseMonetaryInput } from '../utils/monetaryInput.js';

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
  const { t, locale } = useI18n();
  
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
  const quebecHadSpouse = ref(undefined)
  const quebecSpouseNetIncome = ref(undefined)
  const numberOfDependents = ref(undefined)
  const numberOfChildrenUnder18 = ref(undefined)
  const numberOfDependentsWithDisabilities = ref(undefined)

  const monetaryFields = {
    income, selfEmploymentIncome, capitalGainsBeforeJune25, capitalGainsAfterJune25,
    eligibleDividends, ineligibleDividends, otherIncome, rrspDeduction, medicalExpenses,
    quebecSpouseNetIncome,
  };
  const monetaryDrafts = reactive({});
  const hasInvalidAmounts = computed(() => Object.entries(monetaryDrafts).some(([field, draft]) =>
    !!draft.error && (field !== 'quebecSpouseNetIncome' || requiresQuebecSpouseNetIncome.value)
  ));

  function setMonetaryInput(field, text, locale) {
    if (!Object.hasOwn(monetaryFields, field)) throw new RangeError(`Unknown monetary field: ${field}`);
    const { error, value } = parseMonetaryInput(text, locale);
    monetaryDrafts[field] = { text, locale, error };
    monetaryFields[field].value = value;
  }

  const setAmount = field => value => {
    const { valid, error } = validateStoreAction('calculator', field, value);
    if (valid) delete monetaryDrafts[field];
    else monetaryDrafts[field] = { text: String(value), error };
    monetaryFields[field].value = valid ? value : undefined;
    return valid;
  };

  const provinceCode = computed(() => {
    if (!selectedRegion.value) return null;
    if (!Object.hasOwn(provinceCodeMap, selectedRegion.value)) {
      throw new RangeError(`Unsupported province or territory: ${selectedRegion.value}`);
    }
    return provinceCodeMap[selectedRegion.value];
  });
  const quebecMedicalSpouseStatus = computed(() =>
    resolveQuebecMedicalSpouseStatus(maritalStatus.value, quebecHadSpouse.value)
  );
  const needsQuebecMedicalSpouseConfirmation = computed(() =>
    resolveQuebecMedicalSpouseStatus(maritalStatus.value) === 'unknown'
  );
  const requiresQuebecSpouseNetIncome = computed(() =>
    provinceCode.value === 'QC' && medicalExpenses.value > 0 && quebecMedicalSpouseStatus.value === 'spouse'
  );
  // An answer to line 12 should not be carried over to a different marital status.
  watch(maritalStatus, () => { quebecHadSpouse.value = undefined; }, { flush: 'sync' });

  const totalCapitalGains = computed(() =>
    (capitalGainsBeforeJune25.value ?? 0) + (capitalGainsAfterJune25.value ?? 0)
  );
  const currentTaxParams = computed(() => getTaxParams(yearStore.selectedTaxYear));
  const annualIncome = computed(() => {
    if (!provinceCode.value || hasInvalidAmounts.value) return null;
    const year = yearStore.selectedTaxYear;
    return calculateAnnualIncome({
      year,
      region: provinceCode.value,
      contributions: getContributionsForProvince(year, provinceCode.value),
      salary: income.value ?? 0,
      periodMultiplier: periodMultiplier.value,
      selfEmploymentIncome: selfEmploymentIncome.value ?? 0,
      otherIncome: otherIncome.value ?? 0,
      eligibleDividends: eligibleDividends.value ?? 0,
      ineligibleDividends: ineligibleDividends.value ?? 0,
      capitalGains: totalCapitalGains.value,
      rrspDeduction: rrspDeduction.value ?? 0,
    });
  });
  const annualField = name => computed(() => annualIncome.value?.[name] ?? 0);
  const grossCashAnnual = annualField('grossCash');
  const pensionPlanContributionAnnual = annualField('pension');
  const eiPremiumAnnual = annualField('ei');
  const qpipContributionAnnual = annualField('qpip');

  const returnInputs = computed(() => annualIncome.value && ({
    ...annualIncome.value,
    year: yearStore.selectedTaxYear,
    region: provinceCode.value,
    params: currentTaxParams.value,
    medicalExpenses: medicalExpenses.value ?? 0,
    maritalStatus: maritalStatus.value,
  }));
  const federalReturn = computed(() => returnInputs.value && calculateFederalTax(returnInputs.value));
  const regionalReturn = computed(() => {
    const inputs = returnInputs.value;
    if (!inputs) return null;
    const { year, region, params } = inputs;
    const brackets = getProvincialBrackets(year, region);
    if (region !== 'QC') {
      return calculateRegionalTax({
        ...inputs,
        brackets,
        params: {
          personalAmountMax: params.provincialBasicPersonalAmounts[region],
          phaseOut: params.bpaPhaseOut,
          employmentCap: params.credits.employmentAmount,
        },
      });
    }

    const { employee } = inputs.pensionBreakdown;
    return calculateQuebecTax({
      ...inputs,
      brackets,
      bpa: params.provincialBasicPersonalAmounts.QC,
      hadSpouse: quebecHadSpouse.value,
      spouseNetIncome: quebecSpouseNetIncome.value,
      // Schedule F line 43.1 excludes the employee enhanced QPP deduction.
      healthServicesFundDeduction: inputs.pensionDeduction + inputs.qpipDeduction
        - employee.firstAdditional - employee.secondAdditional,
    });
  });
  const netFederalTaxAnnual = computed(() => federalReturn.value?.tax ?? 0);
  const healthServicesFundContributionAnnual = computed(() => regionalReturn.value?.healthServicesFund ?? 0);
  const netProvincialTaxAnnual = computed(() => provinceCode.value === 'QC'
    ? (regionalReturn.value?.base ?? 0)
    : (regionalReturn.value?.tax ?? 0)
  );

  const incomeTaxAnnual = computed(() => netFederalTaxAnnual.value + netProvincialTaxAnnual.value);
  const totalContributionsAnnual = computed(() =>
    pensionPlanContributionAnnual.value + eiPremiumAnnual.value + qpipContributionAnnual.value
    + healthServicesFundContributionAnnual.value
  );
  const totalDeductionsAnnual = computed(() => incomeTaxAnnual.value + totalContributionsAnnual.value);
  const netIncomeAfterCreditsAnnual = computed(() => grossCashAnnual.value - totalDeductionsAnnual.value);

  const perPeriod = amount => computed(() => amount.value / periodMultiplier.value);
  const grossCashPerPeriod = perPeriod(grossCashAnnual);
  const netFederalTaxPerPeriod = perPeriod(netFederalTaxAnnual);
  const netProvincialTaxPerPeriod = perPeriod(netProvincialTaxAnnual);
  const pensionPlanContributionPerPeriod = perPeriod(pensionPlanContributionAnnual);
  const eiPremiumPerPeriod = perPeriod(eiPremiumAnnual);
  const qpipContributionPerPeriod = perPeriod(qpipContributionAnnual);
  const healthServicesFundContributionPerPeriod = perPeriod(healthServicesFundContributionAnnual);
  const incomeTaxPerPeriod = perPeriod(incomeTaxAnnual);
  const totalContributionsPerPeriod = perPeriod(totalContributionsAnnual);
  const totalTaxPerPeriod = perPeriod(totalDeductionsAnnual);
  const netIncomeAfterCreditsPerPeriod = perPeriod(netIncomeAfterCreditsAnnual);

  const shareOfGross = amount => computed(() =>
    grossCashAnnual.value > 0 ? ((amount.value / grossCashAnnual.value) * 100).toFixed(1) : '0.0'
  );
  const federalTaxPercentage = shareOfGross(netFederalTaxAnnual);
  const provincialTaxPercentage = shareOfGross(netProvincialTaxAnnual);
  const cppTaxPercentage = shareOfGross(pensionPlanContributionAnnual);
  const eiTaxPercentage = shareOfGross(eiPremiumAnnual);
  const qpipTaxPercentage = shareOfGross(qpipContributionAnnual);
  const healthServicesFundPercentage = shareOfGross(healthServicesFundContributionAnnual);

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
    const categoryKey = getCategoryKeyById(categoryId);
    const namedKey = `budgetCategories.y${year}.${categoryKey}.name`;
    const named = translate(namedKey, '');
    if (named) return named;
    const allocationKey = `federalBudget.categories.y${year}.${categoryKey}`;
    return translate(allocationKey, getCategoryNameById(categoryId));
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
    locale.value;
    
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
    setIncome: setAmount('income'),

    setSelectedRegion: createValidatedAction('calculator', 'selectedRegion', function(region) {
      selectedRegion.value = region;
    }),

    setSelfEmploymentIncome: setAmount('selfEmploymentIncome'),
    setCapitalGainsBeforeJune25: setAmount('capitalGainsBeforeJune25'),
    setCapitalGainsAfterJune25: setAmount('capitalGainsAfterJune25'),
    setEligibleDividends: setAmount('eligibleDividends'),
    setIneligibleDividends: setAmount('ineligibleDividends'),
    setOtherIncome: setAmount('otherIncome'),
    setRrspDeduction: setAmount('rrspDeduction'),
    setMedicalExpenses: setAmount('medicalExpenses'),

    setQuebecHadSpouse: function(value) {
      if (value !== undefined && typeof value !== 'boolean') return false;
      quebecHadSpouse.value = value;
    },

    setQuebecSpouseNetIncome: setAmount('quebecSpouseNetIncome'),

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
      for (const field of Object.keys(monetaryFields)) setAmount(field)(undefined);
      maritalStatus.value = '';
      quebecHadSpouse.value = undefined;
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
    medicalExpenses,
    monetaryDrafts,
    hasInvalidAmounts,
    maritalStatus,
    quebecHadSpouse,
    quebecSpouseNetIncome,
    numberOfDependents,
    numberOfChildrenUnder18,
    numberOfDependentsWithDisabilities,
    
    // Computed values
    provinceCode,
    quebecMedicalSpouseStatus,
    needsQuebecMedicalSpouseConfirmation,
    requiresQuebecSpouseNetIncome,
    annualIncome,
    federalReturn,
    regionalReturn,
    grossCashAnnual,
    grossCashPerPeriod,
    incomeTaxPerPeriod,
    totalContributionsPerPeriod,
    totalDeductionsAnnual,
    netIncomeAfterCreditsAnnual,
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
    healthServicesFundContributionPerPeriod,
    healthServicesFundPercentage,
    totalTaxPerPeriod,
    netIncomeAfterCreditsPerPeriod,
    federalBudgetData,
    sortedBudgetData,
    sortedBudgetCategories,
    
    // Actions
    setMonetaryInput,
    ...actions
  }
})