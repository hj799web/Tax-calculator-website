import { defineStore } from "pinia";
import { ref, computed } from "vue";
import { createValidatedAction } from '@/utils/storeActionWrapper.js';
import { getTaxParams, SUPPORTED_TAX_YEARS } from '../constants/annualParameters.js';

const STORAGE_KEY = 'fiscalInsights.incomeYear';
const DEFAULT_INCOME_YEAR = '2025';

function restoreTaxYear() {
  try {
    const saved = typeof localStorage !== 'undefined' ? localStorage.getItem(STORAGE_KEY) : null;
    if (SUPPORTED_TAX_YEARS.includes(saved)) return saved;
  } catch {
    // The calculator still works when browser storage is disabled.
  }
  return DEFAULT_INCOME_YEAR;
}

export const useYearStore = defineStore('year', () => {
  const taxYears = SUPPORTED_TAX_YEARS.map(id => ({
    id,
    incomeYear: id,
    filingYear: getTaxParams(id).filingYear,
  }));
  const selectedTaxYear = ref(restoreTaxYear());
  const filingYear = computed(() => getTaxParams(selectedTaxYear.value).filingYear);
  const rateYear = computed(() => selectedTaxYear.value);
  const provisional = computed(() => getTaxParams(selectedTaxYear.value).provisional);
  
  // Computed property to determine which budget data to use
  // Maps tax year to budget fiscal year
  const budgetYear = computed(() => {
    if (selectedTaxYear.value === '2023') return '2023-2024';
    return '2025-26';
  });
  
  // Function to change the selected year
  const setSelectedTaxYear = createValidatedAction('year', 'selectedTaxYear', function(year) {
    getTaxParams(year);
    selectedTaxYear.value = year;
    try {
      if (typeof localStorage !== 'undefined') localStorage.setItem(STORAGE_KEY, year);
    } catch {
      // Keep the new selection in memory.
    }
  });
  
  return {
    taxYears,
    selectedTaxYear,
    filingYear,
    rateYear,
    provisional,
    budgetYear,
    setSelectedTaxYear
  };
});
