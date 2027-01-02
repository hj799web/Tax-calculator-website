<template>
  <div class="result-box fi-panel">
    <h2
      id="calculator-results-title"
      class="result-title fi-editorial"
      tabindex="-1"
    >
      {{ t('result.title') }}
    </h2>
    <div v-if="resultsReady">
      <p class="result-context">
        {{ incomeAndFiling }} · {{ period }}
      </p>
      <dl class="result-summary">
        <div
          class="result-item net-income"
          data-summary="annualTakeHome"
        >
          <dt>{{ t('result.annualTakeHome') }}</dt>
          <dd class="fi-number">
            {{ formatCurrency(annualTakeHome) }}
          </dd>
        </div>
        <div
          class="result-item"
          data-summary="monthlyTakeHome"
        >
          <dt>{{ t('result.monthlyTakeHome') }}</dt>
          <dd class="fi-number">
            {{ formatCurrency(monthlyTakeHome) }}
          </dd>
        </div>
        <div
          class="result-item"
          data-summary="annualGross"
        >
          <dt>{{ t('result.annualGross') }}</dt>
          <dd class="fi-number">
            {{ formatCurrency(annualGross) }}
          </dd>
        </div>
        <div
          class="result-item total-tax"
          data-summary="annualDeductions"
        >
          <dt>{{ t('result.annualDeductions') }}</dt>
          <dd class="fi-number">
            {{ formatCurrency(annualDeductions) }}
          </dd>
        </div>
      </dl>

      <button
        type="button"
        class="result-edit-income fi-button fi-button--outline"
        @click="editIncome"
      >
        {{ t('home.journey.editIncome') }}
      </button>

      <details
        class="result-details"
        open
      >
        <summary>{{ t('result.details') }}</summary>
        <p class="result-context">
          {{ t('result.payPeriodFigures') }} · {{ period }}
        </p>
        <p class="result-context">
          {{ t('result.shareOfGross') }}
        </p>
        <dl>
          <div
            v-for="row in displayRows"
            :key="row.key"
            class="result-item"
            :class="{
              'total-tax': row.key === 'totalDeductions',
              'net-income': row.key === 'takeHome',
            }"
            :data-result="row.key"
          >
            <dt>{{ row.label }}</dt>
            <dd class="fi-number">
              {{ row.formattedAmount }} ({{ row.formattedShare }})
            </dd>
          </div>
        </dl>
        <TaxPieChart :rows="rows" />
      </details>

      <button
        type="button"
        class="result-breakdown-link fi-button"
        @click="openSpendingIllustration"
      >
        {{ t('result.exploreTaxes') }}
      </button>
      <p class="calculator-note">
        {{ t('result.illustrativeSpending') }}
      </p>

      <div class="result-notes">
        <p
          v-for="note in notes"
          :key="note"
        >
          {{ note }}
        </p>
      </div>
      <button
        type="button"
        class="export-button fi-button"
        :aria-label="t('result.exportPdfAria')"
        @click="throttledExportToPDF"
      >
        {{ t('result.exportPdf') }}
      </button>
    </div>
    <div
      v-else
      class="placeholder-text"
    >
      <p>
        {{ placeholderText }}
      </p>
    </div>
    <div
      v-if="resultsReady && exportFailed"
      class="error-message"
      role="alert"
    >
      {{ t('result.pdf.error') }}
    </div>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, ref } from 'vue'
import { storeToRefs } from 'pinia'
import { useCalculator } from '@/domains/calculator/composables/calculator.js'
import { useCalculatorStore } from '@/domains/calculator/store/calculator.js'
import { usePdfGenerator } from '@/domains/calculator/composables/pdfGenerator.js'
import { useTaxResults } from '@/domains/calculator/composables/taxResults.js'
import TaxPieChart from '@/domains/calculator/components/TaxPieChart.vue'
import { useTaxBreakdownPopup } from '@/utils/taxBreakdownPopup.js'
import throttle from 'lodash.throttle'
import { useI18n } from '@/i18n'

const { t } = useI18n()
const { canCalculate, hasInvalidAmounts } = useCalculator()
const calculatorStore = useCalculatorStore()
const {
  income,
  selfEmploymentIncome,
  capitalGainsBeforeJune25,
  capitalGainsAfterJune25,
  eligibleDividends,
  ineligibleDividends,
  otherIncome,
  selectedRegion,
  grossCashAnnual,
  totalDeductionsAnnual,
  netIncomeAfterCreditsAnnual,
} = storeToRefs(calculatorStore)
const results = useTaxResults()
const { rows, incomeAndFiling, period, notes, formatCurrency } = results
const { exportToPDF } = usePdfGenerator(results)
const popupUtils = useTaxBreakdownPopup()
const exportFailed = ref(false)

const incomeEntered = computed(() => [
  income.value,
  selfEmploymentIncome.value,
  capitalGainsBeforeJune25.value,
  capitalGainsAfterJune25.value,
  eligibleDividends.value,
  ineligibleDividends.value,
  otherIncome.value,
].some((value) => value !== undefined))

const resultsReady = computed(() =>
  canCalculate.value && incomeEntered.value && !hasInvalidAmounts.value
)

const annualTakeHome = computed(() => netIncomeAfterCreditsAnnual.value)
const monthlyTakeHome = computed(() => netIncomeAfterCreditsAnnual.value / 12)
const annualGross = computed(() => grossCashAnnual.value)
const annualDeductions = computed(() => totalDeductionsAnnual.value)

const placeholderText = computed(() => {
  if (hasInvalidAmounts.value) return t('calculator.validation.resultsUnavailable')
  if (!selectedRegion.value) return t('home.journey.missingRegion')
  if (!incomeEntered.value) return t('home.journey.missingIncome')
  return t('result.placeholder')
})

const displayRows = computed(() => {
  const takeHome = rows.value.find((row) => row.key === 'takeHome')
  const rest = rows.value.filter((row) => row.key !== 'takeHome')
  return takeHome ? [takeHome, ...rest] : rows.value
})
const openSpendingIllustration = () => {
  popupUtils.navigateToTaxBreakdown('breakdown')
}
const editIncome = () => {
  const section = document.getElementById('calculator-income')
  const field = document.getElementById('employmentIncome')
  const target = field || section
  if (!target) return
  target.focus({ preventScroll: true })
  target.scrollIntoView({ block: 'start' })
}
const throttledExportToPDF = throttle(async () => {
  exportFailed.value = !(await exportToPDF())
}, 2000, { trailing: false })
onBeforeUnmount(() => throttledExportToPDF.cancel())
</script>

<style scoped>
.result-title { font-family: var(--fi-font-editorial); font-size: var(--fi-text-2xl); font-weight: 400; letter-spacing: -0.015em; line-height: 1.25; text-align: left; margin-bottom: 0.5rem; }
.result-title:focus { outline: 2px solid var(--fi-midnight); outline-offset: 2px; }
@media (max-width: 768px) {
  .result-title { font-size: var(--fi-text-xl); }
}
.result-box { background: var(--fi-surface); border: 1px solid var(--fi-stone); border-radius: var(--fi-radius); padding: 1rem; box-shadow: none; }
.result-summary { margin: 0 0 1rem; }
.result-item { display: flex; justify-content: space-between; gap: 12px; padding: 6px 0; }
.result-item dd { margin: 0; text-align: right; }
.result-context, .result-notes { color: #475569; font-size: 0.9rem; }
.result-notes { margin: 1rem 0; }
.result-notes p { margin: 0.5rem 0; }
.result-details { margin: 0 0 1rem; }
.result-details summary { min-height: 44px; display: flex; align-items: center; cursor: pointer; }
.result-breakdown-link,
.result-edit-income,
.export-button { width: 100%; min-height: 44px; margin-top: 0.75rem; }

@media (max-width: 600px) {
  .card-title, .card-content, .summary-card, .main-category-header, .other-category-header, .subcategory-header, .gov-ops-header, .tax-expenditure-header, .tile-title, .tile-amount, .slider-labels {
    writing-mode: initial !important;
    text-orientation: initial !important;
    transform: none !important;
    display: block !important;
    white-space: normal !important;
    word-break: break-word !important;
  }
  .result-box { padding: 1rem; }
  .result-item { flex-direction: column; align-items: flex-start; }
  .result-item dd { text-align: left; }
}
</style>
