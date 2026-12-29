<template>
  <figure class="electoral-chart fi-chart">
    <figcaption class="electoral-chart-caption">
      {{ caption }}
    </figcaption>
    <div
      v-if="hasSeries"
      class="electoral-chart-canvas"
    >
      <Line
        :data="chartData"
        :options="chartOptions"
        :aria-label="caption"
        role="img"
      />
    </div>
    <p
      v-else
      class="electoral-unavailable"
    >
      {{ unavailableLabel }}
    </p>
    <div class="fi-table-wrap">
      <table class="electoral-chart-table fi-table">
        <caption>{{ tableCaption }}</caption>
        <thead>
          <tr>
            <th scope="col">
              {{ yearLabel }}
            </th>
            <th
              v-for="item in visibleSeries"
              :key="item.id"
              scope="col"
              class="fi-num"
            >
              {{ item.label }}
            </th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="(year, index) in years"
            :key="year"
          >
            <th scope="row">
              {{ year }}
            </th>
            <td
              v-for="item in visibleSeries"
              :key="`${item.id}-${year}`"
              class="fi-num"
            >
              {{ formatCell(item.values[index], item.statuses && item.statuses[index]) }}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </figure>
</template>

<script setup>
import { computed } from 'vue'
import { Line } from 'vue-chartjs'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js'
import { applyFiChartTypography } from '@/assets/chartTypography.js'
import { formatSignedMillions } from '../format/electoralFormat.js'
import { FI_CHART_ACTUAL, FI_CHART_PROJECTION } from '@/design-system/chartPalette.js'
import { sharedScale } from '../fiscal/signConvention.js'

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend)
applyFiChartTypography(ChartJS)

const props = defineProps({
  years: { type: Array, required: true },
  series: { type: Array, required: true },
  caption: { type: String, required: true },
  tableCaption: { type: String, required: true },
  yearLabel: { type: String, required: true },
  unavailableLabel: { type: String, required: true },
  sourceBlankLabel: { type: String, default: '' },
  sourceDashLabel: { type: String, default: '' },
  locale: { type: String, default: 'en' },
  yAxisLabel: { type: String, required: true },
})

const visibleSeries = computed(() => props.series.filter((item) => Array.isArray(item.values)))
const hasSeries = computed(() => visibleSeries.value.length > 0)

const chartData = computed(() => ({
  labels: props.years.map(String),
  datasets: visibleSeries.value.map((item, index) => ({
    label: item.label,
    data: item.values,
    borderColor: index === 0 ? FI_CHART_ACTUAL : FI_CHART_PROJECTION,
    backgroundColor: index === 0 ? FI_CHART_ACTUAL : FI_CHART_PROJECTION,
    borderDash: index === 0 ? [] : [6, 4],
    tension: 0,
    spanGaps: false,
  })),
}))

const chartOptions = computed(() => {
  const scale = sharedScale(visibleSeries.value.map((item) => item.values))
  return {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: visibleSeries.value.length > 1 },
      tooltip: {
        callbacks: {
          label(context) {
            const formatted = formatSignedMillions(context.parsed.y, props.locale)
            return `${context.dataset.label}: ${formatted ?? props.unavailableLabel}`
          },
        },
      },
    },
    scales: {
      y: {
        min: scale.min,
        max: scale.max,
        title: { display: true, text: props.yAxisLabel },
      },
    },
  }
})

function formatCell(value, status) {
  const formatted = formatSignedMillions(value, props.locale)
  if (formatted != null) return formatted
  if (status === 'source_blank' && props.sourceBlankLabel) return props.sourceBlankLabel
  if (status === 'source_dash' && props.sourceDashLabel) return props.sourceDashLabel
  return props.unavailableLabel
}
</script>

<style scoped>
.electoral-chart {
  margin: 0;
}
.electoral-chart-caption {
  font-weight: 600;
  margin-bottom: 0.75rem;
}
.electoral-chart-canvas {
  height: 280px;
  margin-bottom: 1rem;
}
.electoral-chart-table {
  width: 100%;
  border-collapse: collapse;
}
.electoral-chart-table th,
.electoral-chart-table td {
  border: 1px solid #d9e2ec;
  padding: 0.4rem 0.55rem;
  text-align: left;
}
.electoral-unavailable {
  color: #52606d;
}
</style>
