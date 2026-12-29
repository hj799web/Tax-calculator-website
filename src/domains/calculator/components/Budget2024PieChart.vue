<template>
  <div class="budget2024-pie-chart fi-chart">
    <div
      v-if="canCalculate"
      class="chart-wrapper"
    >
      <!-- Chart Container -->
      <div
        class="pie-chart-container"
        role="img"
        :aria-label="t('federalBudget.charts.ariaLabel', 'Budget 2024 Allocation Chart')"
      >
        <div class="pie-chart-inner-container">
          <Pie
            :data="chartData"
            :options="chartOptions"
            :plugins="[htmlLegendPlugin]"
          />
        </div>
      </div>
      <!-- Legend container using a Vue ref -->
      <div
        ref="legendRef"
        class="legend-container"
      />
    </div>
    <div
      v-else
      class="no-data"
    >
      <p>{{ t('federalBudget.noChartData') }}</p>
    </div>
  </div>
</template>

<script setup>
import { computed, ref, onMounted } from 'vue'
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from 'chart.js/auto'
import { applyFiChartTypography } from '@/assets/chartTypography.js'
import { Pie } from 'vue-chartjs'
import { storeToRefs } from 'pinia'
import { useCalculatorStore } from '@/domains/calculator/store/calculator.js'
import { generateColors, formatCurrency, formatPercent } from '@/domains/calculator/utils/chartUtils.js'
import { htmlLegendPlugin } from '@/domains/calculator/utils/htmlLegendPlugin.js'
import { federalBudget2024Data } from '@/domains/calculator/constants/taxData.js'
import { useCalculator } from '@/domains/calculator/composables/calculator.js'
// import { useYearStore } from '@/domains/calculator/store/year.js'
import { useI18n } from '@/i18n'

// Register Chart.js components
ChartJS.register(ArcElement, Tooltip, Legend)
applyFiChartTypography(ChartJS)

// Create a ref for the legend container
const legendRef = ref(null)

// Extract reactive state and flags
const { netFederalTaxPerPeriod } = storeToRefs(useCalculatorStore())
const { canCalculate } = useCalculator()
// const yearStore = useYearStore()
const { t } = useI18n()

// Helper: return label as-is for proposed allocations (policy buckets)
const getCategoryLabel = (name) => name

// Compute "proposed" Budget 2024 data from policy allocation buckets
const budget2024DataComputed = computed(() => {
  const total = federalBudget2024Data.reduce((acc, item) => acc + item.amount, 0)
  if (total === 0) {
    return federalBudget2024Data.map(item => ({
      category: getCategoryLabel(item.category),
      amount: 0,
    }))
  }
  return federalBudget2024Data.map(item => ({
    category: getCategoryLabel(item.category),
    amount: (item.amount / total) * netFederalTaxPerPeriod.value,
  }))
})

// Debug: log chart data on mount
onMounted(() => {
  console.log('Budget2024PieChart chartData:', chartData.value)
})

// Prepare chart data
const chartData = computed(() => ({
  labels: budget2024DataComputed.value.map(x => x.category),
  datasets: [
    {
      label: t('federalBudget.title'),
      data: budget2024DataComputed.value.map(x => x.amount),
      backgroundColor: generateColors(budget2024DataComputed.value.length),
      borderWidth: 1,
    },
  ],
}))

// Chart options (pass the legend ref to the plugin)
const chartOptions = computed(() => ({
  responsive: true,
  maintainAspectRatio: true,
  plugins: {
    htmlLegend: {
      container: legendRef, // use the Vue ref
    },
    legend: {
      display: false, // hide default legend
    },
    title: {
      display: true,
      text: t('federalBudget.chartTitles.y2024Proposed', 'Budget 2023–2024'),
      font: { size: 14, family: 'Inter, system-ui, sans-serif', weight: '600' }
    },
    tooltip: {
      enabled: true,
      position: 'nearest',
      external: null, // Allow tooltip to render outside the canvas
      usePointStyle: true,
      callbacks: {
        label: (ctx) => {
          const val = ctx.parsed
          const ds = ctx.dataset.data
          const total = ds.reduce((a, b) => a + b, 0)
          const perc = total ? ((val / total) * 100) : 0
          return `${ctx.label}: ${formatCurrency(val)} (${formatPercent(perc)})`
        },
      },
    },
  },
}))
</script>

<style scoped>
.budget2024-pie-chart {
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 100%;
  max-width: 412px;
  margin: 0 auto;
  transition: none;
  position: relative;
  z-index: 1;
}

.budget2024-pie-chart:hover {
  transform: none;
  box-shadow: none;
}

.chart-wrapper {
  display: flex;
  flex-direction: column;
  gap: 10px;
  width: 100%;
  margin: 0 auto;
  padding: 10px;
  background: var(--fi-surface-strong);
  border: 1px solid var(--fi-stone);
  border-radius: var(--fi-radius);
  box-shadow: none;
  transition: none;
  position: relative;
}

.chart-wrapper:hover {
  transform: none;
  box-shadow: none;
}

.pie-chart-container {
  width: 100%;
  max-width: 420px;
  height: clamp(220px, 60vw, 360px);
  position: relative;
  display: flex;
  justify-content: center;
  align-items: center;
  margin: 0 auto;
}

.pie-chart-inner-container {
  width: 100%;
  height: 100%;
  display: flex;
  justify-content: center;
  align-items: center;
  position: relative;
}

.legend-container {
  width: 100%;
  max-width: 420px;
  font-size: clamp(10px, 0.4vw + 9px, 12px);
  text-align: left;
  margin: 5px auto;
  padding: 10px;
  background: var(--fi-ivory);
  border: 1px solid var(--fi-stone);
  border-radius: var(--fi-radius);
  box-shadow: none;
  transition: none;
  overflow-y: auto;
  max-height: 200px;
}

.legend-container:hover {
  transform: none;
}

.no-data {
  padding: 15px;
  color: #7f8c8d;
  font-size: 14px;
  text-align: center;
  background: #f8f9fa;
  border-radius: 10px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
}

:deep(.chartjs-tooltip) {
  z-index: 10;
  pointer-events: none;
  position: absolute;
}

@media (max-width: 600px) {
  .budget2024-pie-chart {
    max-width: 315px;
  }
  
  .chart-wrapper {
    padding: 8px;
    gap: 8px;
  }
  
  .pie-chart-container { height: clamp(200px, 70vw, 300px); }
  .legend-container { font-size: 13px; }
}
</style> 
