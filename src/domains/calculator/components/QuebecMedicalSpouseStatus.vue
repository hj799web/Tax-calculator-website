<template>
  <div v-if="showConfirmation">
    <label
      class="input-label"
      for="quebecHadSpouse"
    >
      {{ t('calculator.inputs.deductions.quebecMedicalSpouse.label') }}
    </label>
    <select
      id="quebecHadSpouse"
      class="input-field fi-select"
      :value="value"
      aria-describedby="quebec-had-spouse-help"
      @change="update"
    >
      <option value="">
        {{ t('calculator.inputs.deductions.quebecMedicalSpouse.placeholder') }}
      </option>
      <option value="yes">
        {{ t('calculator.inputs.deductions.quebecMedicalSpouse.yes') }}
      </option>
      <option value="no">
        {{ t('calculator.inputs.deductions.quebecMedicalSpouse.no') }}
      </option>
    </select>
    <p
      id="quebec-had-spouse-help"
      class="input-note"
    >
      {{ t('calculator.inputs.deductions.quebecMedicalSpouse.help') }}
    </p>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useCalculatorStore } from '@/domains/calculator/store/calculator.js'
import { useI18n } from '@/i18n'

const calculator = useCalculatorStore()
const { t } = useI18n()
const showConfirmation = computed(() => calculator.provinceCode === 'QC'
  && calculator.medicalExpenses > 0
  && calculator.needsQuebecMedicalSpouseConfirmation)
const value = computed(() => calculator.quebecHadSpouse === undefined
  ? ''
  : calculator.quebecHadSpouse ? 'yes' : 'no')

function update(event) {
  const answer = event.target.value
  calculator.setQuebecHadSpouse(answer === '' ? undefined : answer === 'yes')
}
</script>

<style scoped>
.input-label {
  display: block;
}

.input-note {
  color: #475569;
  font-size: 0.9rem;
  margin: 0.5rem 0 0;
}
</style>
