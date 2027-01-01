/* eslint-disable */
<template>
  <select
    id="calculator-region"
    v-model="selectedRegion"
    class="select-region fi-select"
    :aria-label="t('calculator.regionSelector.aria')"
  >
    <option
      disabled
      value=""
      style="font-style: italic;"
    >
      {{ t('calculator.regionSelector.placeholder') }}
    </option>
    <option
      v-for="option in regionOptions"
      :key="option.value"
      :value="option.value"
    >
      {{ option.label }}
    </option>
  </select>
</template>

<script setup>
import { useCalculatorStore } from '@/domains/calculator/store/calculator';
import { storeToRefs } from 'pinia'
import { regions } from '../constants/taxData';
import { computed } from 'vue'
import { useI18n } from '@/i18n'

const calculatorStore = useCalculatorStore()
const { selectedRegion } = storeToRefs(calculatorStore)

const { t } = useI18n()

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
}

const regionOptions = computed(() =>
  regions.map((region) => ({
    value: region,
    label: t(`calculator.regionSelector.options.${provinceCodeMap[region] ?? region}`)
  }))
)
</script>

<style scoped>
.select-region {
  width: 100%;
}

.select-region option {
  padding: 0.75rem;
  background: white;
  color: #2c3e50;
}
</style> 
