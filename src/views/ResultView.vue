<template>
  <div class="result-box fi-panel">
    <h2
      v-if="canCalculate"
      class="result-title fi-editorial"
    >
      {{ t('result.title') }}
    </h2>
    <div v-if="canCalculate">
      <p class="result-context">
        {{ incomeAndFiling }} · {{ period }}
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

      <button
        type="button"
        class="result-breakdown-link fi-button fi-button--outline"
        @click="openSpendingIllustration"
      >
        {{ t('result.viewSpending') }}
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

      <TaxPieChart :rows="rows" />
    </div>
    <div
      v-else
      class="placeholder-text"
    >
      <p>
        {{ t(hasInvalidAmounts ? 'calculator.validation.resultsUnavailable' : 'result.placeholder') }}
      </p>
    </div>
    <div
      v-if="canCalculate && exportFailed"
      class="error-message"
      role="alert"
    >
      {{ t('result.pdf.error') }}
    </div>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, ref } from 'vue'
import { useCalculator } from '@/domains/calculator/composables/calculator.js'
import { usePdfGenerator } from '@/domains/calculator/composables/pdfGenerator.js'
import { useTaxResults } from '@/domains/calculator/composables/taxResults.js'
import TaxPieChart from '@/domains/calculator/components/TaxPieChart.vue'
import { useTaxBreakdownPopup } from '@/utils/taxBreakdownPopup.js'
import throttle from 'lodash.throttle'
import { useI18n } from '@/i18n'

const { t } = useI18n()
const { canCalculate, hasInvalidAmounts } = useCalculator()
const results = useTaxResults()
const { rows, incomeAndFiling, period, notes } = results
const { exportToPDF } = usePdfGenerator(results)
const popupUtils = useTaxBreakdownPopup()
const exportFailed = ref(false)
const displayRows = computed(() => {
  const takeHome = rows.value.find((row) => row.key === 'takeHome')
  const rest = rows.value.filter((row) => row.key !== 'takeHome')
  return takeHome ? [takeHome, ...rest] : rows.value
})
const openSpendingIllustration = () => {
  popupUtils.navigateToTaxBreakdown('breakdown')
}
const throttledExportToPDF = throttle(async () => {
  exportFailed.value = !(await exportToPDF())
}, 2000, { trailing: false })
onBeforeUnmount(() => throttledExportToPDF.cancel())
</script>

<style scoped>
.result-title { font-family: var(--fi-font-editorial); font-size: var(--fi-text-2xl); font-weight: 400; letter-spacing: -0.015em; line-height: 1.25; text-align: left; margin-bottom: 0.5rem; }
@media (max-width: 768px) {
  .result-title { font-size: var(--fi-text-xl); }
}
.result-box { background: var(--fi-surface); border: 1px solid var(--fi-stone); border-radius: var(--fi-radius); padding: 1rem; box-shadow: none; }
.result-item { display: flex; justify-content: space-between; gap: 12px; padding: 6px 0; }
.result-item dd { margin: 0; text-align: right; }
.result-context, .result-notes { color: #475569; font-size: 0.9rem; }
.result-notes { margin: 1rem 0; }
.result-notes p { margin: 0.5rem 0; }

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
