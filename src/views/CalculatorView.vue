/* eslint-disable */
<template>
  <div class="calculator-container fi-panel">
    <h2 class="title fi-editorial">
      {{ t('calculator.title') }}
    </h2>
    <p class="description">
      {{ t('calculator.description') }}
    </p>

    <div class="simulator-button-container">
      <router-link
        to="/simulator"
        class="simulator-button fi-button"
        :aria-label="t('calculator.simulator.aria')"
      >
        {{ t('calculator.simulator.cta') }}
      </router-link>
    </div>

    <div class="calculator-primary-income">
      <IncomeInput />
    </div>

    <details
      ref="additionalSection"
      class="calculator-disclosure"
      :open="additionalOpen"
      @toggle="additionalOpen = $event.target.open"
    >
      <summary>
        <h3 class="section-title">
          {{ t('calculator.sections.additionalIncome') }}
        </h3>
        <span class="calculator-disclosure__state">
          {{ additionalOpen ? t('calculator.sections.hide') : t('calculator.sections.show') }}
        </span>
      </summary>
      <AdditionalIncomeInputs />
    </details>

    <details
      ref="deductionsSection"
      class="calculator-disclosure"
      :open="deductionsOpen"
      @toggle="deductionsOpen = $event.target.open"
    >
      <summary>
        <h3 class="section-title">
          {{ t('calculator.sections.deductions') }}
        </h3>
        <span class="calculator-disclosure__state">
          {{ deductionsOpen ? t('calculator.sections.hide') : t('calculator.sections.show') }}
        </span>
      </summary>
      <DeductionsAndCreditsInputs />
    </details>
  </div>
</template>

<script setup>
import { computed, nextTick, ref, watch } from 'vue'
import { storeToRefs } from 'pinia'
import IncomeInput from '@/domains/calculator/components/IncomeInput.vue'
import AdditionalIncomeInputs from '@/domains/calculator/components/AdditionalIncomeInputs.vue'
import DeductionsAndCreditsInputs from '@/domains/calculator/components/DeductionsAndCreditsInputs.vue'
import { useCalculatorStore } from '@/domains/calculator/store/calculator.js'
import { useI18n } from '@/i18n'

const { t } = useI18n()
const calculatorStore = useCalculatorStore()
const monetaryDrafts = calculatorStore.monetaryDrafts
const {
  selfEmploymentIncome,
  capitalGainsBeforeJune25,
  capitalGainsAfterJune25,
  eligibleDividends,
  ineligibleDividends,
  otherIncome,
  rrspDeduction,
  medicalExpenses,
  quebecSpouseNetIncome,
  maritalStatus,
  quebecHadSpouse,
  numberOfDependents,
  numberOfChildrenUnder18,
  numberOfDependentsWithDisabilities,
} = storeToRefs(calculatorStore)

const additionalSection = ref(null)
const deductionsSection = ref(null)
const additionalOpen = ref(false)
const deductionsOpen = ref(false)

const additionalFields = [
  ['selfEmploymentIncome', selfEmploymentIncome],
  ['capitalGainsBeforeJune25', capitalGainsBeforeJune25],
  ['capitalGainsAfterJune25', capitalGainsAfterJune25],
  ['eligibleDividends', eligibleDividends],
  ['ineligibleDividends', ineligibleDividends],
  ['otherIncome', otherIncome],
]

const deductionMoneyFields = [
  ['rrspDeduction', rrspDeduction],
  ['medicalExpenses', medicalExpenses],
  ['quebecSpouseNetIncome', quebecSpouseNetIncome],
]

function moneyActive(field, value) {
  const draft = monetaryDrafts[field]
  if (draft?.error) return true
  return value !== undefined && value !== 0
}

function countActive(value) {
  return value !== undefined && value !== 0 && value !== ''
}

const additionalActive = computed(() =>
  additionalFields.some(([field, value]) => moneyActive(field, value.value))
)

const deductionsActive = computed(() =>
  deductionMoneyFields.some(([field, value]) => moneyActive(field, value.value))
  || Boolean(maritalStatus.value)
  || quebecHadSpouse.value !== undefined
  || countActive(numberOfDependents.value)
  || countActive(numberOfChildrenUnder18.value)
  || countActive(numberOfDependentsWithDisabilities.value)
)

async function revealIfNeeded() {
  await nextTick()
  if (additionalActive.value || additionalSection.value?.querySelector('.input-error, .input-error-field')) {
    additionalOpen.value = true
  }
  if (deductionsActive.value || deductionsSection.value?.querySelector('.input-error, .input-error-field')) {
    deductionsOpen.value = true
  }
}

watch(
  [
    additionalActive,
    deductionsActive,
    monetaryDrafts,
    numberOfDependents,
    numberOfChildrenUnder18,
    numberOfDependentsWithDisabilities,
  ],
  revealIfNeeded,
  { immediate: true, deep: true }
)
</script>

<style scoped>
.calculator-container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 1rem;
  background: var(--fi-surface);
  backdrop-filter: none;
  border-radius: var(--fi-radius);
  box-shadow: none;
  border: 1px solid var(--fi-stone);
  animation: none;
  transform: none;
}

.title {
  font-size: var(--fi-text-2xl);
  font-weight: 400;
  letter-spacing: -0.015em;
  line-height: 1.25;
  color: var(--fi-midnight);
  margin-bottom: 0.5rem;
  text-align: left;
  background: none;
  font-family: var(--fi-font-editorial);
}

.description {
  font-size: 1rem;
  color: #4a5568;
  margin-bottom: 0.75rem;
  text-align: left;
  line-height: 1.5;
}

.section-title {
  font-family: var(--fi-font-editorial);
  font-size: var(--fi-text-2xl);
  font-weight: 400;
  letter-spacing: -0.015em;
  line-height: 1.25;
  color: var(--fi-midnight);
  margin: 0;
  position: relative;
  padding-left: 0;
}

.simulator-button-container {
  margin: 0.75rem 0;
}

.simulator-button {
  text-decoration: none;
}

@media (max-width: 768px) {
  .calculator-container { padding: 1rem; }
  .title { font-size: var(--fi-text-xl); }
  .section-title { font-size: var(--fi-text-xl); }
}
</style>
