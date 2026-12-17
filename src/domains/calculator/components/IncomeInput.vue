<template>
  <MonetaryInput
    id="employmentIncome"
    field="income"
    :label="t('calculator.inputs.employment.label')"
    :placeholder="employmentPlaceholder"
    :aria-label="t('calculator.inputs.employment.aria')"
  />

  <!-- Tax Breakdown Popup -->
  <TaxBreakdownPopup
    v-model="showTaxBreakdownPopup"
    :tax-amount="netFederalTaxAnnual"
    @navigate="handleNavigateToBreakdown"
  />
</template>

<script setup>
/* eslint-disable */
import { ref, watch, computed } from 'vue'
import { useCalculatorStore } from '@/domains/calculator/store/calculator.js'
import { useSalaryStore } from '@/domains/calculator/store/salary.js'
import { storeToRefs } from 'pinia'
import MonetaryInput from './MonetaryInput.vue'
import { useTaxBreakdownPopup } from '@/utils/taxBreakdownPopup.js'
import TaxBreakdownPopup from '@/components/TaxBreakdownPopup.vue'
import { useI18n } from '@/i18n'

const calculatorStore = useCalculatorStore()
const salaryStore = useSalaryStore()
const { selectedSalaryRate } = storeToRefs(salaryStore)
const { income, selectedRegion, netFederalTaxAnnual } = storeToRefs(calculatorStore)
const { t } = useI18n()

const salaryKeyMap = {
  Annual: 'annual',
  Monthly: 'monthly',
  'Bi-weekly': 'biweekly',
  Weekly: 'weekly',
  Daily: 'daily',
  Hourly: 'hourly'
}

const salaryLabel = computed(() => {
  const key = salaryKeyMap[selectedSalaryRate.value]
  return key ? t(`calculator.salary.options.${key}`) : (selectedSalaryRate.value || '')
})

const employmentPlaceholder = computed(() => {
  const rate = salaryLabel.value ? salaryLabel.value.toLowerCase() : ''
  return t('calculator.inputs.employment.placeholder', { rate })
})

// Popup state
const showTaxBreakdownPopup = ref(false)

const popupUtils = useTaxBreakdownPopup()

// Watch for key calculator inputs to trigger popup
watch(
  [income, selectedRegion, netFederalTaxAnnual],
  ([newIncome, newRegion, newFederalTax], [, _prevRegion, prevFederalTax]) => {
    const incomeValue = Number(newIncome)
    const regionValue = typeof newRegion === 'string' ? newRegion.trim() : ''
    const federalTaxValue = Number(newFederalTax)

    if (!Number.isFinite(incomeValue) || incomeValue <= 0) {
      return
    }

    if (!regionValue) {
      return
    }

    // Check if region has been set (any non-empty value)
    const regionChanged = Boolean(regionValue)

    if (!Number.isFinite(federalTaxValue) || federalTaxValue <= 0) {
      return
    }

    if (!popupUtils.shouldShowPopup()) {
      return
    }

    const previousTax = Number(prevFederalTax)
    const taxChanged = !Number.isFinite(previousTax) || Math.abs(previousTax - federalTaxValue) > 0.009

    if (!taxChanged && !regionChanged) {
      return
    }

    setTimeout(() => {
      showTaxBreakdownPopup.value = true
      popupUtils.markPopupShown()
    }, 350)
  }
)

const handleNavigateToBreakdown = (targetTab = 'breakdown') => {
  popupUtils.navigateToTaxBreakdown(targetTab)
}
</script>
