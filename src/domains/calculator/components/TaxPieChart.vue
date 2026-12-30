<template>
  <div class="pie-chart-container fi-chart">
    <h3 class="fi-editorial">
      {{ t('result.chartTitle') }}
    </h3>
    <div
      v-if="hasSlices"
      class="pie-chart-inner-container"
      aria-hidden="true"
    >
      <Pie
        :data="chartData"
        :options="chartOptions"
      />
    </div>
    <p v-else>
      {{ t('result.chartUnavailable') }}
    </p>
    <ul class="tax-legend fi-legend">
      <li
        v-for="row in slices"
        :key="row.key"
      >
        <span
          class="tax-legend-swatch"
          :style="{ backgroundColor: taxSliceColor(row) }"
          aria-hidden="true"
        />
        {{ sliceText(row) }}
      </li>
    </ul>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { Chart, ArcElement, Tooltip } from 'chart.js'
import { applyFiChartTypography } from '@/assets/chartTypography.js'
import { Pie } from 'vue-chartjs'
import { useI18n } from '@/i18n'
import { taxSliceColor } from '@/design-system/chartPalette.js'

Chart.register(ArcElement, Tooltip)
applyFiChartTypography(Chart)

const props = defineProps({
  rows: { type: Array, required: true },
})
const { t } = useI18n()

const slices = computed(() => props.rows.filter((row) => row.color))
const hasSlices = computed(() => slices.value.every(({ amount }) => amount >= 0)
  && slices.value.some(({ amount }) => amount > 0))
const sliceText = (row) => t('result.chartSlice', {
  label: row.label,
  amount: row.formattedAmount,
  share: row.formattedShare,
})
const chartData = computed(() => ({
  labels: slices.value.map((row) => row.label),
  datasets: [{
    data: slices.value.map((row) => row.amount),
    backgroundColor: slices.value.map((row) => taxSliceColor(row)),
    borderWidth: 1,
  }],
}))
const chartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: { display: false },
    tooltip: {
      callbacks: {
        label: ({ dataIndex }) => sliceText(slices.value[dataIndex]),
      },
    },
  },
}
</script>

<style scoped>
.pie-chart-container {
  width: 100%;
  max-width: 420px;
  margin: 16px auto;
  position: relative;
}

.pie-chart-inner-container {
  width: 100%;
  height: clamp(220px, 60vw, 360px);
  display: flex;
  justify-content: center;
  align-items: center;
  margin: 0 auto 16px;
}

.tax-legend {
  max-width: 420px;
  font-size: clamp(12px, 0.6vw + 10px, 14px);
  line-height: 1.4;
  list-style: none;
  padding: 0;
  margin: 0;
}

.tax-legend-swatch {
  display: inline-block;
  width: 0.8em;
  height: 0.8em;
  margin-inline-end: 0.35em;
}

/* Responsive adjustments */
@media (max-width: 480px) {
  .pie-chart-inner-container { height: clamp(200px, 70vw, 300px); }
}
</style> 
