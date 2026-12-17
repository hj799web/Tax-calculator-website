import { computed } from 'vue'
import { useCalculatorStore } from '@/domains/calculator/store/calculator.js'
import { storeToRefs } from 'pinia';
import { useVuelidate } from '@vuelidate/core'
import { numeric, minValue, maxValue, helpers } from '@vuelidate/validators'
import { validateStoreAction } from '@/utils/storeValidation.js'

export const useCalculator = () => {

  const calculatorStore = useCalculatorStore();

  const {
    selectedRegion,
    hasInvalidAmounts,
    numberOfDependents,
    numberOfChildrenUnder18,
    numberOfDependentsWithDisabilities
  } = storeToRefs(calculatorStore);

  // Helper function to sanitize numeric input
  const sanitizeNumericInput = (value) => {
    if (value === undefined || value === '') return undefined;
    // Remove any non-numeric characters except decimal point
    const sanitized = String(value).replace(/[^0-9.]/g, '');
    // Ensure only one decimal point
    const parts = sanitized.split('.');
    if (parts.length > 2) {
      return parseFloat(parts[0] + '.' + parts.slice(1).join(''));
    }
    return parseFloat(sanitized);
  };

  // Helper function to validate decimal places
  const maxDecimalPlaces = (maxPlaces) => (value) => {
    if (value === undefined || value === '') return true;
    const decimalStr = String(value).split('.')[1];
    return !decimalStr || decimalStr.length <= maxPlaces;
  };

  // Helper function to check correct type
  const checkCorrectType = (value) => {
    return value === undefined || typeof value === 'number';
  };

  const MAX_DEPENDENTS = 20;

  const rules = computed(() => ({
    numberOfDependents: {
      numeric,
      checkCorrectType,
      minValue: minValue(0),
      maxValue: maxValue(MAX_DEPENDENTS),
      maxDecimalPlaces: helpers.withMessage(
        'Must be a whole number',
        maxDecimalPlaces(0)
      )
    },
    numberOfChildrenUnder18: {
      numeric,
      checkCorrectType,
      minValue: minValue(0),
      maxValue: maxValue(MAX_DEPENDENTS),
      maxDecimalPlaces: helpers.withMessage(
        'Must be a whole number',
        maxDecimalPlaces(0)
      )
    },
    numberOfDependentsWithDisabilities: {
      numeric,
      checkCorrectType,
      minValue: minValue(0),
      maxValue: maxValue(MAX_DEPENDENTS),
      maxDecimalPlaces: helpers.withMessage(
        'Must be a whole number',
        maxDecimalPlaces(0)
      )
    }
  }))

  const v$ = useVuelidate(rules, {
    numberOfDependents,
    numberOfChildrenUnder18,
    numberOfDependentsWithDisabilities
  })

  const canCalculate = computed(() => {
    return validateStoreAction('calculator', 'selectedRegion', selectedRegion.value).valid
      && !hasInvalidAmounts.value && !v$.value.$invalid && !v$.value.$error
  });

  return {
    v$,
    sanitizeNumericInput,
    canCalculate,
    hasInvalidAmounts
  }
}