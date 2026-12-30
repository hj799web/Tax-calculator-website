<template>
  <div class="evidence-chart fi-chart">
    <div
      class="evidence-chart-canvas"
      role="img"
      :aria-label="ariaLabel"
    >
      <Line
        :data="chartData"
        :options="chartOptions"
      />
    </div>
    <p class="evidence-chart-note fi-source">
      {{ note }}
    </p>
  </div>
</template>

<script setup>
import { computed } from 'vue';
import { FI_CHART_ACTUAL } from '@/design-system/chartPalette.js';
import { Line } from 'vue-chartjs';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import { applyFiChartTypography } from '@/assets/chartTypography.js';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend);
applyFiChartTypography(ChartJS);

const props = defineProps({
  labels: { type: Array, required: true },
  values: { type: Array, required: true },
  label: { type: String, required: true },
  ariaLabel: { type: String, required: true },
  note: { type: String, required: true },
  unitLabel: { type: String, default: '' },
  inspectIndex: { type: Number, default: -1 },
});

const emit = defineEmits(['inspect']);

const chartData = computed(() => ({
  labels: props.labels,
  datasets: [
    {
      label: props.label,
      data: props.values,
      borderColor: FI_CHART_ACTUAL,
      backgroundColor: FI_CHART_ACTUAL,
      spanGaps: false,
      tension: 0,
      pointRadius: props.values.map((_, index) => (index === props.inspectIndex ? 5 : 3)),
      pointHoverRadius: 6,
    },
  ],
}));

const chartOptions = computed(() => ({
  responsive: true,
  maintainAspectRatio: false,
  interaction: { mode: 'index', intersect: false },
  plugins: {
    legend: { display: false },
    tooltip: {
      callbacks: {
        label(context) {
          const raw = context.raw;
          return raw === null || raw === undefined ? props.label : `${props.label}: ${raw}`;
        },
      },
    },
  },
  onClick(_event, elements) {
    if (elements.length) emit('inspect', elements[0].index);
  },
  scales: {
    x: { ticks: { maxRotation: 0, autoSkip: true, maxTicksLimit: 8 } },
    y: {
      beginAtZero: false,
      title: { display: true, text: props.unitLabel || '' },
    },
  },
}));
</script>

<style scoped>
.evidence-chart-canvas {
  height: 320px;
  position: relative;
}
.evidence-chart-note {
  margin: 0.75rem 0 0;
  color: #4b5563;
  font-size: 0.9rem;
}
</style>
