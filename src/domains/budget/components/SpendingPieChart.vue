<template>
  <div
    class="spending-pie-chart fi-chart"
    :class="{ 'dark-mode': darkMode }"
  >
    <h3 class="chart-title">
      {{ i18nText('chartsPanel.sections.spendingBreakdown', 'Spending Breakdown') }}
    </h3>
    <p class="chart-note">
      {{ i18nText('chartsPanel.spendingNote', 'Bars show signed CAD billions. Negative amounts are historical offsets, not pie slices.') }}
    </p>

    <div
      v-if="!hasValidData"
      class="no-data-message"
    >
      {{ i18nText('chartsPanel.spendingEmpty', 'Adjust spending sliders to view the breakdown.') }}
    </div>

    <div
      v-else
      class="chart-container"
    >
      <ul class="signed-breakdown">
        <li
          v-for="category in categories"
          :key="category.id"
          class="signed-breakdown-item"
        >
          <span class="signed-breakdown-name">{{ category.name }}</span>
          <span
            class="signed-breakdown-amount"
            :class="{ negative: category.amount < 0 }"
          >{{ formatSignedBillions(category.amount) }}</span>
        </li>
      </ul>
      <div
        class="chart-canvas"
        :style="{ height: `${chartHeight}px` }"
      >
        <Bar
          v-if="chartMounted"
          :key="chartLayoutKey"
          ref="barChart"
          :data="chartData"
          :options="chartOptions"
          :height="chartHeight"
          :width="width"
        />
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { Bar } from 'vue-chartjs';
import {
  Chart as ChartJS,
  BarElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend,
  Title,
} from 'chart.js';
import { applyFiChartTypography } from '@/assets/chartTypography.js';
import { useBudgetSimulatorStore } from '@/domains/budget/store/budgetSimulator';
import { useI18n, getCategoryName } from '@/i18n';
import { chartColor, FI_CHART_NEGATIVE } from '@/design-system/chartPalette.js';

ChartJS.register(BarElement, CategoryScale, LinearScale, Tooltip, Legend, Title);
applyFiChartTypography(ChartJS);

const props = defineProps({
  darkMode: {
    type: Boolean,
    default: false
  },
  height: {
    type: [String, Number],
    default: 300
  },
  width: {
    type: [String, Number],
    default: 300
  }
});

const budgetStore = useBudgetSimulatorStore();
const { t, locale } = useI18n();
const i18nText = (key, fallback = '') => {
  const value = t(key);
  return value === key ? fallback : value;
};

const chartMounted = ref(false);
const barChart = ref(null);
const viewportWidth = ref(typeof window === 'undefined' ? 1024 : window.innerWidth);
const chartLayoutKey = computed(() => (viewportWidth.value > 768 ? 'wide' : 'narrow'));

function updateViewportWidth() {
  viewportWidth.value = window.innerWidth;
  barChart.value?.chart?.resize();
}

function leafAmount(child) {
  if (child.adjustable === false) return Number(child.baseAmount) || 0;
  return (Number(child.baseAmount) || 0) * (Number(child.adjustmentFactor) || 0);
}

function localizedSpendingName(id, fallback = '', item = null) {
  if (item?.displayNameEn || item?.displayNameFr) {
    return locale.value === 'fr'
      ? (item.displayNameFr || item.displayNameEn)
      : (item.displayNameEn || item.displayNameFr);
  }
  return getCategoryName(id, 'spending') || fallback || id;
}

function formatSignedBillions(value) {
  const amount = Number(value) || 0;
  const decimals = Math.abs(amount) < 0.05 ? 3 : 1;
  const formatted = Math.abs(amount).toFixed(decimals);
  return amount < 0 ? `$-${formatted}B` : `$${formatted}B`;
}

const categories = computed(() => {
  locale.value;
  const result = [];

  for (const category of Object.values(budgetStore.spendingCategories)) {
    if (!category.isGroup) continue;
    for (const child of Object.values(category.children || {})) {
      const amount = leafAmount(child);
      if (amount === 0) continue;
      result.push({
        id: child.id,
        name: localizedSpendingName(child.id, child.name, child),
        amount,
        color: child.color
      });
    }
  }

  if (budgetStore.fixedCosts.publicDebtCharges) {
    result.push({
      id: 'publicDebtCharges',
      name: localizedSpendingName('publicDebtCharges', 'Public debt charges'),
      amount: budgetStore.debtServicing,
      color: '#667EEA'
    });
  }
  if (budgetStore.fixedCosts.netActuarialLosses) {
    result.push({
      id: 'netActuarialLosses',
      name: localizedSpendingName('netActuarialLosses', 'Net actuarial losses'),
      amount: budgetStore.actuarialLosses,
      color: '#4C51BF'
    });
  }

  return result;
});

const chartHeight = computed(() => Math.max(Number(props.height) || 300, categories.value.length * 32));

const hasValidData = computed(() => {
  return Array.isArray(categories.value)
    && categories.value.length > 0
    && categories.value.every(cat => cat && typeof cat.amount === 'number');
});

const chartData = computed(() => {
  const safeCategories = Array.isArray(categories.value) ? categories.value : [];
  return {
    labels: safeCategories.map(cat => cat?.name || 'Unknown'),
    datasets: [
      {
        data: safeCategories.map(cat => (typeof cat?.amount === 'number' && !isNaN(cat.amount) ? cat.amount : 0)),
        backgroundColor: safeCategories.map((cat, index) => (cat?.amount < 0 ? FI_CHART_NEGATIVE : chartColor(index))),
        borderWidth: 1,
        borderColor: props.darkMode ? '#2D3748' : '#FFFFFF'
      }
    ]
  };
});

const chartOptions = computed(() => {
  locale.value;
  return {
    indexAxis: 'y',
    responsive: true,
    maintainAspectRatio: false,
    animation: {
      duration: 400
    },
    plugins: {
      legend: {
        display: false
      },
      tooltip: {
        callbacks: {
          label: (context) => {
            const value = Number(context.raw);
            if (!Number.isFinite(value)) {
              return `${context.label || 'Unknown'}: ${i18nText('chartsPanel.spendingInvalid', 'Invalid data')}`;
            }
            return `${context.label || 'Unknown'}: ${formatSignedBillions(value)}`;
          }
        },
        backgroundColor: props.darkMode ? '#4A5568' : '#FFFFFF',
        titleColor: props.darkMode ? '#E2E8F0' : '#2D3748',
        bodyColor: props.darkMode ? '#E2E8F0' : '#2D3748',
        borderColor: props.darkMode ? '#2D3748' : '#E2E8F0',
        borderWidth: 1,
        padding: 10,
        displayColors: true
      },
      title: {
        display: false
      }
    },
    scales: {
      x: {
        ticks: {
          color: props.darkMode ? '#E2E8F0' : '#2D3748',
          callback: (value) => formatSignedBillions(value),
          maxTicksLimit: viewportWidth.value > 768 ? undefined : 3,
          font: { size: viewportWidth.value > 768 ? 12 : 11, family: 'Inter, system-ui, sans-serif', weight: '400' }
        },
        grid: {
          color: props.darkMode ? '#4A5568' : '#E2E8F0'
        },
        title: {
          display: true,
          text: i18nText('chartsPanel.axis.amountLabel', 'Billions of Dollars'),
          color: props.darkMode ? '#E2E8F0' : '#2D3748'
        }
      },
      y: {
        ticks: {
          display: viewportWidth.value > 768,
          color: props.darkMode ? '#E2E8F0' : '#2D3748',
          autoSkip: false,
          font: { size: 11, family: 'Inter, system-ui, sans-serif', weight: '400' }
        },
        grid: {
          display: false
        }
      }
    }
  };
});

onMounted(() => {
  chartMounted.value = true;
  updateViewportWidth();
  window.addEventListener('resize', updateViewportWidth);
});

onUnmounted(() => {
  chartMounted.value = false;
  window.removeEventListener('resize', updateViewportWidth);
});
</script>

<style scoped>
.spending-pie-chart {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 1rem;
  background-color: var(--fi-surface);
  border: 1px solid var(--fi-stone);
  border-radius: var(--fi-radius);
  box-shadow: none;
  width: 100%;
  max-width: 100%;
  overflow: hidden;
}

.dark-mode {
  background-color: #2D3748;
  color: #E2E8F0;
}

.chart-title {
  font-family: var(--fi-font-ui);
  font-size: var(--fi-text-lg);
  font-weight: 600;
  color: var(--fi-midnight);
  margin-bottom: 0.35rem;
  text-align: center;
  width: 100%;
}

.chart-note {
  margin: 0 0 1rem;
  color: #4a5568;
  font-size: 0.9rem;
  text-align: center;
}

.chart-container {
  width: 100%;
  position: relative;
}

.chart-canvas {
  width: 100%;
  max-width: 100%;
  margin-top: 1rem;
  position: relative;
  overflow: hidden;
}

.chart-canvas :deep(canvas) {
  max-width: 100% !important;
}

.signed-breakdown {
  list-style: none;
  margin: 0;
  padding: 0;
  width: 100%;
  display: grid;
  gap: 0.35rem;
}

.signed-breakdown-item {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 1rem;
  font-size: 0.9rem;
}

.signed-breakdown-name {
  min-width: 0;
}

.signed-breakdown-amount {
  flex: 0 0 auto;
  white-space: nowrap;
}

.signed-breakdown-amount.negative {
  color: #c53030;
  font-weight: 600;
}

.no-data-message {
  text-align: center;
  color: #718096;
  padding: 2rem;
  font-style: italic;
}

@media (max-width: 768px) {
  .spending-pie-chart {
    padding: 0.75rem;
  }

  .chart-title {
    font-size: var(--fi-text-lg);
  }

  .chart-canvas {
    min-height: 280px;
  }

  .signed-breakdown-item {
    gap: 0.5rem;
    font-size: 0.85rem;
  }
}
</style>
