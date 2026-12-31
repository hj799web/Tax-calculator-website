<template>
  <!-- Federal Budget Breakdown Section -->
  <section class="federal-budget-section fi-panel">
    <h2 class="section-title fi-editorial">
      {{ translate('federalBudget.title', 'Federal Budget Allocation') }}
    </h2>
    <p class="calculator-note">
      {{ translate('federalBudget.illustrative', 'These spending shares are illustrative estimates. They do not trace an individual tax payment to a specific government program.') }}
    </p>
    <p class="calculator-note">
      {{ t('taxYear.budgetFiscalYear', { fiscalYear: yearStore.budgetYear }) }}
    </p>
    <p
      v-if="yearStore.budgetYear === '2023-2024'"
      class="allocation-description"
    >
      {{ translate('federalBudget.descriptions.budget2024', 'These charts summarize the 2023–2024 federal budget: one shows the comprehensive allocation; the other shows the proposed Budget 2023–2024 allocations.') }}
      {{ translate('federalBudget.explanations.budget2024', 'Two views: ‘2023–2024 Canada Federal Budget Allocation Chart’ (comprehensive) and ‘Budget 2023–2024’ (proposed).') }}
    </p>
    <p
      v-else-if="yearStore.budgetYear === '2025-26'"
      class="allocation-description"
    >
      {{ translate('federalBudget.descriptions.estimates2025', 'The 2025–26 Federal Main Estimates chart presents the government’s planned spending allocations for the fiscal year, as set out in the Treasury Board’s current expenditure forecasts.') }}
    </p>
    <p
      v-else
      class="allocation-description"
    >
      {{ translate('federalBudget.descriptions.historic', 'The 2022–2023 Canada\'s Federal Budget Allocation Chart offers a detailed yet simplified breakdown of how the Canadian federal government spent its money during the 2022–2023 fiscal year—data sourced from the Public Accounts of Canada financial report.') }}
    </p>
    

    <!-- Charts Section -->
    <section class="charts-section fi-chart">
      <h2 class="section-title fi-editorial">
        {{ translate('federalBudget.chartsTitle', 'Budget Visualizations') }}
      </h2>
      <div
        v-if="netFederalTaxPerPeriod > 0"
        class="charts-wrapper"
      >
        <!-- Render the appropriate chart(s) based on selected year -->
        <template v-if="yearStore.budgetYear === '2022-2023'">
          <!-- Historic single chart -->
          <FederalBudgetPieChart />
        </template>
        <template v-else-if="yearStore.budgetYear === '2023-2024'">
          <!-- 2023–2024 Comprehensive Budget Chart -->
          <FederalBudget2024PieChart />
        </template>
        <template v-else-if="yearStore.budgetYear === '2025-26'">
          <!-- 2025–2026 Budget Chart -->
          <Budget2025PieChart />
        </template>
        <template v-else>
          <!-- Fallback: use current/default spending data -->
          <FederalBudgetPieChart />
        </template>
      </div>
      <div
        v-else
        class="no-federal-taxes"
      >
        {{ translate('federalBudget.noData', 'No federal taxes to visualize') }}
      </div>
    </section>
  </section>

  <!-- Combined Total Federal Tax Allocated Section -->
  <section class="allocation-table-section total-federal-tax-allocated fi-panel">
    <div class="allocation-insulated">
      <h2 class="section-title fi-editorial">
        {{ translate('federalBudget.total.title', 'Total Federal Tax Allocated') }}
      </h2>
      <div class="allocation-total">
        <span>{{ translate('federalBudget.total.label', 'Total Federal Tax Allocated:') }}</span>
        <span>{{ formatCurrency(netFederalTaxPerPeriod) }}</span>
      </div>
      <!-- Normal-sized sort button -->
      <button
        class="sort-button fi-button fi-button--outline"
        :aria-label="translate('federalBudget.sortButton', 'Sort by Amount ({order})', { 'order': nextSortOrder })"
        :title="translate('federalBudget.sortButton', 'Sort by Amount ({order})', { 'order': nextSortOrder })"
        :disabled="netFederalTaxPerPeriod <= 0"
        @click="toggleLocalSortOrder"
      >
        {{ translate('federalBudget.sortButton', 'Sort by Amount ({order})', { 'order': nextSortOrder }) }}
      </button>
      <div class="fi-table-wrap">
        <table class="allocation-table fi-table">
          <thead>
            <tr>
              <th>{{ translate('federalBudget.table.category', 'Category') }}</th>
              <th class="fi-num">
                {{ translate('federalBudget.table.amount', 'Amount') }}
              </th>
              <th class="fi-num">
                {{ translate('federalBudget.table.percentage', 'Percentage') }}
              </th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="category in tableSortedCategories"
              :key="category.id"
            >
              <td>{{ category.name }}</td>
              <td class="fi-num">
                {{ formatCurrency(category.allocatedAmount) }}
              </td>
              <td class="fi-num">
                {{ category.percentage.toFixed(2) }}%
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </section>
</template>

<script setup lang="js">
import { computed, ref } from 'vue'
import { formatCurrency } from '@/domains/calculator/utils/chartUtils.js'
import { useCalculatorStore } from '@/domains/calculator/store/calculator.js'
import { useYearStore } from '@/domains/calculator/store/year.js'
import { storeToRefs } from 'pinia'
import FederalBudgetPieChart from '@/domains/calculator/components/FederalBudgetPieChart.vue'
import FederalBudget2024PieChart from '@/domains/calculator/components/FederalBudget2024PieChart.vue'
import Budget2025PieChart from '@/domains/calculator/components/Budget2025PieChart.vue'
import { useI18n } from '@/i18n'


const { t } = useI18n()
const translate = (key, fallback = '', params) => {
  const value = t(key, params)
  return value === key ? fallback : value
}

const { netFederalTaxPerPeriod, sortedBudgetCategories } = storeToRefs(useCalculatorStore())
const yearStore = useYearStore()
// Local-only sort for this table
const localSortOrder = ref((typeof window !== 'undefined' && window.localStorage.getItem('federalTableSortOrder')) || 'desc')
const toggleLocalSortOrder = () => {
  localSortOrder.value = localSortOrder.value === 'asc' ? 'desc' : 'asc'
  try {
    window.localStorage.setItem('federalTableSortOrder', localSortOrder.value)
  } catch (e) {
    // Benign in private mode or blocked storage environments
    if (typeof console !== 'undefined' && typeof console.debug === 'function') {
      console.debug('localStorage not available for federal table sort preference')
    }
  }
}
const nextSortOrder = computed(() => (localSortOrder.value === 'asc' ? 'DESC' : 'ASC'))
const tableSortedCategories = computed(() => {
  const rows = [...(sortedBudgetCategories?.value || [])]
  return rows.sort((a, b) => localSortOrder.value === 'asc' ? a.allocatedAmount - b.allocatedAmount : b.allocatedAmount - a.allocatedAmount)
})
</script>

<style scoped>
.federal-budget-section {
  background: var(--fi-surface);
  backdrop-filter: none;
  border-radius: var(--fi-radius);
  padding: 2rem;
  margin-bottom: 2rem;
  box-shadow: none;
  border: 1px solid var(--fi-stone);
  animation: none;
}

.section-title {
  font-size: var(--fi-text-2xl);
  font-weight: 400;
  letter-spacing: var(--fi-tracking-tight);
  line-height: var(--fi-leading-tight);
  color: var(--fi-midnight);
  margin-bottom: 1.5rem;
  position: relative;
  padding-left: 1rem;
  background: none;
  font-family: var(--fi-font-editorial);
}

@media (max-width: 768px) {
  .section-title {
    font-size: var(--fi-text-xl);
  }
}

.section-title::before {
  content: '';
  position: absolute;
  left: 0;
  top: 50%;
  transform: translateY(-50%);
  width: 4px;
  height: 70%;
  background: var(--fi-bronze);
  border-radius: 0;
}

.allocation-description, .budget-explanation {
  font-size: clamp(0.95rem, 0.6vw + 0.85rem, 1.1rem);
  line-height: 1.8;
  color: #4a5568;
  margin-bottom: 1.5rem;
  padding: 1rem;
  background: var(--fi-ivory);
  border-radius: var(--fi-radius);
  border: 1px solid var(--fi-stone);
}

.charts-section {
  margin-top: 2rem;
  padding: 1.5rem;
  background: var(--fi-surface);
  border-radius: var(--fi-radius);
  border: 1px solid var(--fi-stone);
}

.charts-wrapper {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  gap: 1.5rem;
  margin-top: 1.5rem;
}

.no-federal-taxes {
  text-align: center;
  padding: 2rem;
  color: #718096;
  font-style: italic;
  background: var(--fi-ivory);
  border-radius: var(--fi-radius);
  border: 1px solid var(--fi-stone);
}

.allocation-table-section {
  background: var(--fi-surface);
  backdrop-filter: none;
  border-radius: var(--fi-radius);
  padding: 2rem;
  margin-top: 2rem;
  box-shadow: none;
  border: 1px solid var(--fi-stone);
  animation: none;
}

.allocation-insulated {
  padding: 1.5rem;
  background: var(--fi-ivory);
  border-radius: var(--fi-radius);
  border: 1px solid var(--fi-stone);
}

.allocation-total {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1rem;
  margin: 1rem 0;
  background: var(--fi-ivory);
  border-radius: var(--fi-radius);
  font-size: clamp(1rem, 0.8vw + 0.95rem, 1.2rem);
  font-weight: 600;
  color: var(--fi-midnight);
}

.sort-button {
  margin-bottom: 1rem;
}

.allocation-table {
  width: 100%;
  border-collapse: separate;
  border-spacing: 0;
  margin-top: 1rem;
}

.allocation-table th,
.allocation-table td {
  padding: 0.85rem 1rem;
  text-align: left;
  border-bottom: 1px solid var(--fi-stone);
}

.allocation-table th.fi-num,
.allocation-table td.fi-num {
  text-align: right;
  font-variant-numeric: tabular-nums lining-nums;
}

.allocation-table th {
  background: var(--fi-ivory);
  font-weight: 600;
  color: var(--fi-muted-text);
}

.allocation-table tr:hover {
  background: var(--fi-stone);
}
  
.allocation-table tr:last-child td {
  border-bottom: none;
}

@keyframes fadeIn {
  from {
    opacity: 0;
    transform: translateY(20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

/* Mobile refinements */
@media (max-width: 768px) {
  .federal-budget-section, .allocation-table-section { padding: 0.75rem; border-radius: var(--fi-radius); }
  .allocation-insulated { padding: 0.75rem; }
}

@media (max-width: 480px) {
  .charts-wrapper { grid-template-columns: 1fr; gap: 1rem; }
  .allocation-table th, .allocation-table td { padding: 0.6rem 0.5rem; }
}
</style>
