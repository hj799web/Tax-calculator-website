<template>
  <div class="calculator-container fi-panel">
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

    <button
      type="button"
      class="calculator-view-results fi-button"
      @click="viewResults"
    >
      {{ t('home.journey.viewResults') }}
    </button>
    <p
      v-if="journeyMessage"
      class="calculator-journey-message"
      role="status"
    >
      {{ journeyMessage }}
    </p>
  </div>
</template>

<script setup>
import { computed, nextTick, ref, watch } from 'vue'
import { storeToRefs } from 'pinia'
import AdditionalIncomeInputs from '@/domains/calculator/components/AdditionalIncomeInputs.vue'
import DeductionsAndCreditsInputs from '@/domains/calculator/components/DeductionsAndCreditsInputs.vue'
import { useCalculatorStore } from '@/domains/calculator/store/calculator.js'
import { useCalculator } from '@/domains/calculator/composables/calculator.js'
import { useI18n } from '@/i18n'

const { t } = useI18n()
const calculatorStore = useCalculatorStore()
const { canCalculate, hasInvalidAmounts } = useCalculator()
const monetaryDrafts = calculatorStore.monetaryDrafts
const {
  income,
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
  selectedRegion,
} = storeToRefs(calculatorStore)

const additionalSection = ref(null)
const deductionsSection = ref(null)
const additionalOpen = ref(false)
const deductionsOpen = ref(false)
const journeyMessage = ref('')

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

const incomeEntered = computed(() =>
  income.value !== undefined
  || additionalFields.some(([, value]) => value.value !== undefined)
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

function focusField(selector) {
  const field = document.querySelector(selector)
  if (!field) return
  field.focus({ preventScroll: true })
  field.scrollIntoView({ block: 'center' })
}

async function viewResults() {
  journeyMessage.value = ''
  await revealIfNeeded()
  await nextTick()

  if (!selectedRegion.value) {
    journeyMessage.value = t('home.journey.missingRegion')
    focusField('#calculator-region')
    return
  }

  if (hasInvalidAmounts.value || !canCalculate.value) {
    const invalid = document.querySelector('.input-error-field, [aria-invalid="true"]')
    if (invalid) {
      invalid.focus({ preventScroll: true })
      invalid.scrollIntoView({ block: 'center' })
    }
    return
  }

  if (!incomeEntered.value) {
    journeyMessage.value = t('home.journey.missingIncome')
    focusField('#employmentIncome')
    return
  }

  const heading = document.getElementById('calculator-results-title')
  if (!heading) return
  heading.focus({ preventScroll: true })
  heading.scrollIntoView({ block: 'start' })
}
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

.calculator-view-results {
  width: 100%;
  min-height: 44px;
  margin-top: 1rem;
}

.calculator-journey-message {
  margin: 0.75rem 0 0;
}

@media (max-width: 768px) {
  .calculator-container { padding: 1rem; }
  .section-title { font-size: var(--fi-text-xl); }
}
</style>
