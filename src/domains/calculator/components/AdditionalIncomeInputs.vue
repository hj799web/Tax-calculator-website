<template>
  <div class="input-group additional-income">
    <p
      id="additional-income-period"
      class="input-note"
    >
      {{ t('calculator.inputs.additionalIncome.annualHelp') }}
    </p>
    <MonetaryInput
      v-for="[field, name] in fields"
      :key="field"
      :field="field"
      :label="t(`calculator.inputs.additionalIncome.${name}.label`)"
      :placeholder="t(`calculator.inputs.additionalIncome.${name}.placeholder`)"
      :aria-label="t(`calculator.inputs.additionalIncome.${name}.aria`)"
      described-by="additional-income-period"
    />
  </div>
</template>

<script setup>
import MonetaryInput from './MonetaryInput.vue'
import { useI18n } from '@/i18n'

const { t } = useI18n()
const fields = [
  ['selfEmploymentIncome', 'selfEmployment'],
  ['capitalGainsBeforeJune25', 'capitalGainsBefore'],
  ['capitalGainsAfterJune25', 'capitalGainsAfter'],
  ['eligibleDividends', 'eligibleDividends'],
  ['ineligibleDividends', 'ineligibleDividends'],
  ['otherIncome', 'otherIncome'],
]
</script>

<style scoped>
.input-group {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 240px), 1fr));
  gap: 1rem;
  margin-bottom: 0.5rem;
}
.input-note {
  grid-column: 1 / -1;
  margin: 0;
  color: #475569;
  font-size: 0.9rem;
}
</style>
