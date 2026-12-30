<template>
  <div class="charts-panel fi-panel">
    <!-- Revenue Sources Chart Section -->
    <div class="chart-section fi-chart">
      <div class="section-header">
        <h2 class="section-title fi-editorial">
          <span class="material-icons icon">bar_chart</span>
          {{ i18nText('chartsPanel.sections.revenueSources', 'Revenue Sources') }}
        </h2>
        <button 
          class="toggle-button" 
          :aria-expanded="isRevenueExpanded"
          aria-controls="revenue-chart-content"
          @click="isRevenueExpanded = !isRevenueExpanded"
        >
          <span class="material-icons">{{ isRevenueExpanded ? 'expand_less' : 'expand_more' }}</span>
          <span class="toggle-text">{{ isRevenueExpanded ? i18nText('chartsPanel.buttons.collapse', 'Collapse') : i18nText('chartsPanel.buttons.expand', 'Expand') }}</span>
        </button>
      </div>
      
      <div 
        v-show="isRevenueExpanded"
        id="revenue-chart-content"
        class="chart-content"
        :class="{ 'collapsed': !isRevenueExpanded }"
      >
        <!-- Display Toggle -->
        <div class="display-toggle">
          <div
            class="toggle-group fi-segmented"
            role="group"
            :aria-label="i18nText('chartsPanel.ariaLabels.displayMode', 'Display mode')"
          >
            <button 
              type="button" 
              class="toggle-option"
              :class="{ 'active': displayMode === 'amount' }"
              aria-pressed="displayMode === 'amount'"
              @click="displayMode = 'amount'"
            >
              {{ i18nText('chartsPanel.displayModes.amount', 'Amount') }}
            </button>
            <button 
              type="button" 
              class="toggle-option"
              :class="{ 'active': displayMode === 'percentage' }"
              aria-pressed="displayMode === 'percentage'"
              @click="displayMode = 'percentage'"
            >
              {{ i18nText('chartsPanel.displayModes.percentage', 'Percentage') }}
            </button>
          </div>
        </div>
        
        <!-- Revenue Chart -->
        <div class="chart-wrapper">
          <div class="chart-container">
            <Bar
              :key="chartUpdateKey"
              :data="revenueChartData"
              :options="revenueChartOptions"
            />
          </div>
        </div>

        <!-- Categories Legend -->
        <div class="chart-legend fi-legend">
          <!-- Income Tax Category -->
          <div class="category-group">
            <div class="category-header">
              <span
                class="legend-color"
                style="background-color: #102331"
                aria-hidden="true"
              />
              <span class="legend-label">{{ i18nText('chartsPanel.legend.incomeTax', "Income Tax") }}</span>
              <span class="legend-value">
                <template v-if="displayMode === 'amount'">
                  {{ formatBillions(getIncomeTaxTotal() || 0) }}
                </template>
                <template v-else>
                  {{ formatShare((getIncomeTaxTotal() || 0) / (getTotalRevenue() || 1) * 100) }}
                </template>
              </span>
            </div>
            
            <!-- Income Tax Items -->
            <div class="category-items">
              <div
                v-for="source in incomeTaxSources"
                :key="source.id"
                class="legend-item"
              >
                <span
                  class="legend-color"
                  :style="{ backgroundColor: sourceDisplayColor(source) }"
                  aria-hidden="true"
                />
                <span
                  class="legend-label"
                  :title="getCategoryName(source.id, 'revenue')"
                >{{ getCategoryName(source.id, 'revenue') }}</span>
                <span class="legend-value">
                  <template v-if="displayMode === 'amount'">
                    {{ formatBillions(Number(source.adjustedAmount) || 0) }}
                  </template>
                  <template v-else>
                    {{ formatShare((Number(source.adjustedAmount) || 0) / (getTotalRevenue() || 1) * 100) }}
                  </template>
                </span>
              </div>
            </div>
          </div>
          
          <!-- Consumption Tax Category -->
          <div class="category-group">
            <div class="category-header">
              <span
                class="legend-color"
                style="background-color: #64717C"
                aria-hidden="true"
              />
              <span class="legend-label">{{ i18nText('chartsPanel.legend.consumptionTax', "Consumption Tax") }}</span>
              <span class="legend-value">
                <template v-if="displayMode === 'amount'">
                  {{ formatBillions(getConsumptionTaxTotal() || 0) }}
                </template>
                <template v-else>
                  {{ formatShare((getConsumptionTaxTotal() || 0) / (getTotalRevenue() || 1) * 100) }}
                </template>
              </span>
            </div>
            
            <!-- Consumption Tax Items -->
            <div class="category-items">
              <div
                v-for="source in consumptionTaxSources"
                :key="source.id"
                class="legend-item"
              >
                <span
                  class="legend-color"
                  :style="{ backgroundColor: sourceDisplayColor(source) }"
                  aria-hidden="true"
                />
                <span
                  class="legend-label"
                  :title="getCategoryName(source.id, 'revenue')"
                >{{ getCategoryName(source.id, 'revenue') }}</span>
                <span class="legend-value">
                  <template v-if="displayMode === 'amount'">
                    {{ formatBillions(Number(source.adjustedAmount) || 0) }}
                  </template>
                  <template v-else>
                    {{ formatShare((Number(source.adjustedAmount) || 0) / (getTotalRevenue() || 1) * 100) }}
                  </template>
                </span>
              </div>
            </div>
          </div>
          
          <!-- Other Revenue Category -->
          <div class="category-group">
            <div class="category-header">
              <span
                class="legend-color"
                style="background-color: #927545"
                aria-hidden="true"
              />
              <span class="legend-label">{{ i18nText('chartsPanel.legend.otherRevenue', "Other Revenue Sources") }}</span>
              <span class="legend-value">
                <template v-if="displayMode === 'amount'">
                  {{ formatBillions(getOtherRevenueTotal() || 0) }}
                </template>
                <template v-else>
                  {{ formatShare((getOtherRevenueTotal() || 0) / (getTotalRevenue() || 1) * 100) }}
                </template>
              </span>
            </div>
            
            <!-- Other Revenue Items -->
            <div class="category-items">
              <div
                v-for="source in otherRevenueSources"
                :key="source.id"
                class="legend-item"
              >
                <span
                  class="legend-color"
                  :style="{ backgroundColor: sourceDisplayColor(source) }"
                  aria-hidden="true"
                />
                <span
                  class="legend-label"
                  :title="getCategoryName(source.id, 'revenue')"
                >{{ getCategoryName(source.id, 'revenue') }}</span>
                <span class="legend-value">
                  <template v-if="displayMode === 'amount'">
                    {{ formatBillions(Number(source.adjustedAmount) || 0) }}
                  </template>
                  <template v-else>
                    {{ formatShare((Number(source.adjustedAmount) || 0) / (getTotalRevenue() || 1) * 100) }}
                  </template>
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
    
    <!-- Spending Breakdown Section -->
    <div class="chart-section fi-chart">
      <div class="section-header">
        <h2 class="section-title fi-editorial">
          <span class="material-icons icon">bar_chart</span>
          {{ i18nText('chartsPanel.sections.spendingBreakdown', 'Spending Breakdown') }}
        </h2>
        <button 
          class="toggle-button" 
          :aria-expanded="isSpendingExpanded"
          aria-controls="spending-chart-content"
          @click="isSpendingExpanded = !isSpendingExpanded"
        >
          <span class="material-icons">{{ isSpendingExpanded ? 'expand_less' : 'expand_more' }}</span>
          <span class="toggle-text">{{ isSpendingExpanded ? i18nText('chartsPanel.buttons.collapse', 'Collapse') : i18nText('chartsPanel.buttons.expand', 'Expand') }}</span>
        </button>
      </div>
      
      <div 
        v-show="isSpendingExpanded"
        id="spending-chart-content"
        class="chart-content"
        :class="{ 'collapsed': !isSpendingExpanded }"
      >
        <!-- Spending Pie Chart -->
        <div class="chart-wrapper">
          <div class="chart-container">
            <SpendingPieChart 
              :dark-mode="false" 
              :height="chartHeight"
              :width="chartWidth"
            />
          </div>
        </div>
      </div>
    </div>

    <div
      v-if="errorMessage"
      class="error-message"
    >
      {{ errorMessage }}
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onUnmounted } from 'vue';
import { useBudgetSimulatorStore } from '../store/budgetSimulator';
import { Bar } from 'vue-chartjs';
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend } from 'chart.js';
import { applyFiChartTypography } from '@/assets/chartTypography.js';
import SpendingPieChart from '@/domains/budget/components/SpendingPieChart.vue';
import { debounce } from 'lodash-es';
import { handleError } from '@/utils/errorHandler.js';
import { useI18n, getCategoryName } from '@/i18n';
import { chartColor } from '@/design-system/chartPalette.js';

// i18n setup
const { t } = useI18n();
const formatBillions = (value) => `$${(Number(value) || 0).toFixed(1)}B`;
const formatShare = (value) => `${(Number(value) || 0).toFixed(1)}%`;
const i18nText = (key, fallback = '') => {
  const value = t(key);
  return value === key ? fallback : value;
};

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);
applyFiChartTypography(ChartJS);

const budgetStore = useBudgetSimulatorStore();

// UI state
const isRevenueExpanded = ref(true);
const isSpendingExpanded = ref(true);
const displayMode = ref('amount');
const chartUpdateKey = ref(0);
const isMobile = ref(window.innerWidth < 768);
const chartHeight = computed(() => (isMobile.value ? '300px' : '350px'));
const chartWidth = computed(() => '100%');
const errorMessage = ref('');

// Watch for changes in revenue sources to update chart
watch(() => budgetStore.revenueSources, () => {
  chartUpdateKey.value += 1;
}, { deep: true });

// Watch for display mode changes
watch(displayMode, () => {
  chartUpdateKey.value += 1;
});

// Get revenue sources data and ensure valid numeric adjustedAmount
const revenueSources = computed(() => {
  return Object.values(budgetStore.revenueSources || {})
    .filter(
      source =>
        source &&
        source.id &&
        source.name &&
        !isNaN(Number(source.adjustedAmount))
    )
    .sort((a, b) => (Number(b.adjustedAmount) || 0) - (Number(a.adjustedAmount) || 0));
});

// Direct methods for calculating category totals with explicit conversion
function getIncomeTaxTotal() {
  try {
    const total = Number(budgetStore.incomeTaxTotal);
    return Number.isFinite(total) ? total : 0;
  } catch (e) {
    handleError(e, (msg) => errorMessage.value = msg);
    return 0;
  }
}

function getConsumptionTaxTotal() {
  try {
    const total = Number(budgetStore.consumptionTaxTotal);
    return Number.isFinite(total) ? total : 0;
  } catch (e) {
    handleError(e, (msg) => errorMessage.value = msg);
    return 0;
  }
}

function getOtherRevenueTotal() {
  try {
    const total = Number(budgetStore.otherRevenueTotal);
    return Number.isFinite(total) ? total : 0;
  } catch (e) {
    handleError(e, (msg) => errorMessage.value = msg);
    return 0;
  }
}

function sourceDisplayColor(source) {
  const index = revenueSources.value.findIndex((item) => item.id === source.id);
  return chartColor(index < 0 ? 0 : index);
}

function getTotalRevenue() {
  try {
    const total = Number(budgetStore.totalRevenue) || 0;
    return total > 0 ? total : 1;
  } catch (e) {
    handleError(e, (msg) => errorMessage.value = msg);
    return 1;
  }
}

// Filtered revenue sources for categories
const incomeTaxSources = computed(() => {
  return revenueSources.value.filter(s =>
    ['personalIncomeTax', 'corporateIncomeTax', 'nonResidentIncomeTax'].includes(s.id)
  );
});

const consumptionTaxSources = computed(() => {
  return revenueSources.value.filter(s =>
    ['gst', 'energyTaxes', 'otherExciseTaxes', 'customsDuties'].includes(s.id)
  );
});

const otherRevenueSources = computed(() => {
  return revenueSources.value.filter(s =>
    ['eiPremiums', 'pollutionPricingProceeds', 'otherRevenue'].includes(s.id)
  );
});

// Chart data
const revenueChartData = computed(() => {
  const sources = revenueSources.value;
  const labels = sources.map(source => getCategoryName(source.id, 'revenue'));
  const total = getTotalRevenue();
  
  let data;
  if (displayMode.value === 'amount') {
    data = sources.map(source => Number(source.adjustedAmount) || 0);
  } else {
    data = sources.map(source =>
      Number(source.adjustedAmount) && total ? (Number(source.adjustedAmount) / total) * 100 : 0
    );
  }
  
  return {
    labels,
    datasets: [
      {
        data,
        backgroundColor: sources.map((source, index) => chartColor(index)),
        borderColor: sources.map((source, index) => chartColor(index)),
        borderWidth: 1,
      }
    ]
  };
});

// Chart options with improved accessibility and responsiveness
const revenueChartOptions = computed(() => {
  return {
    indexAxis: 'y',
    responsive: true,
    maintainAspectRatio: false,
    animation: {
      duration: 500
    },
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
          label: function(context) {
            const source = revenueSources.value[context.dataIndex];
            if (!source) return '';
            const amt = Number(source.adjustedAmount) || 0;
            const total = getTotalRevenue();
            const percentage = total ? ((amt / total) * 100) : 0;
            return displayMode.value === 'amount'
              ? `${formatBillions(amt)} (${formatShare(percentage)})`
              : `${formatShare(percentage)} (${formatBillions(amt)})`;
          }
        }
      }
    },
    scales: {
      x: {
        beginAtZero: true,
        grid: { 
          display: true, 
          drawBorder: true, 
          drawOnChartArea: true, 
          drawTicks: true,
          color: 'rgba(0, 0, 0, 0.1)'
        },
        ticks: {
          callback: function(value) {
            return displayMode.value === 'amount' ? formatBillions(value) : formatShare(value);
          },
          font: { 
            size: isMobile.value ? 11 : 12,
            family: "'Inter', sans-serif"
          },
          maxRotation: 0,
          maxTicksLimit: isMobile.value ? 3 : undefined,
          padding: isMobile.value ? 4 : 10,
          color: '#4A5568'
        },
        title: {
          display: true,
          text: displayMode.value === 'amount'
            ? i18nText('simulator.chartsPanel.axis.amountLabel', i18nText('chartsPanel.axis.amountLabel', 'Billions of Dollars'))
            : i18nText('simulator.chartsPanel.axis.percentageLabel', i18nText('chartsPanel.axis.percentageLabel', 'Percentage of Total Revenue')),
          font: { 
            size: 12,
            family: "'Inter', sans-serif"
          },
          padding: { top: 10, bottom: 10 },
          color: '#4A5568'
        }
      },
      y: {
        grid: { display: false },
        ticks: { 
          font: { 
            size: isMobile.value ? 11 : 12,
            family: "'Inter', sans-serif"
          },
          padding: isMobile.value ? 4 : 10,
          color: '#4A5568',
          callback: function(value, index) {
            const label = this.getLabelForValue(index);
            const limit = isMobile.value ? 16 : 25;
            return label.length > limit ? label.substring(0, limit - 3) + '...' : label;
          }
        }
      }
    },
    layout: {
      padding: {
        left: isMobile.value ? 4 : 10,
        right: isMobile.value ? 4 : 10,
        top: isMobile.value ? 4 : 10,
        bottom: isMobile.value ? 4 : 10
      }
    }
  };
});

// Debounced resize handler
const handleResize = debounce(() => {
  isMobile.value = window.innerWidth < 768;
  chartUpdateKey.value += 1;
}, 250);

onMounted(() => {
  window.addEventListener('resize', handleResize);
});

onUnmounted(() => {
  window.removeEventListener('resize', handleResize);
});
</script>

<style scoped>
.charts-panel {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
  padding: 1.5rem;
  background: var(--fi-surface);
  border-radius: var(--fi-radius);
  box-shadow: none;
  backdrop-filter: none;
  transform: none;
  transition: none;
  contain: content;
  min-width: 0;
  max-width: 100%;
}

.charts-panel:hover {
  transform: none;
  box-shadow: none;
}

.chart-section {
  background: var(--fi-surface-strong);
  border: 1px solid var(--fi-stone);
  border-radius: var(--fi-radius);
  padding: 1.25rem;
  box-shadow: none;
  transform: none;
  transition: none;
  min-width: 0;
  max-width: 100%;
}

.chart-section:hover {
  transform: none;
  box-shadow: none;
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.5rem;
  padding: 1rem;
  background-color: var(--fi-ivory);
  border-bottom: 1px solid #e9ecef;
}

.section-title {
  display: flex;
  align-items: center;
  font-family: var(--fi-font-editorial);
  font-size: var(--fi-text-2xl);
  font-weight: 400;
  letter-spacing: var(--fi-tracking-tight);
  line-height: var(--fi-leading-tight);
  color: var(--fi-midnight);
  margin: 0;
}

@media (max-width: 768px) {
  .section-title {
    font-size: var(--fi-text-xl);
  }
}

.section-title .icon {
  margin-right: 0.5rem;
  font-size: 1.25rem;
  color: #4263eb;
}

.toggle-button {
  display: flex;
  align-items: center;
  padding: 0.5rem;
  color: #4a5568;
  background: none;
  border: none;
  cursor: pointer;
  transition: color 0.2s ease;
}

.toggle-button:hover {
  color: #2d3748;
}

.toggle-button .material-icons {
  font-size: 1.25rem;
}

.toggle-text {
  font-size: 0.875rem;
  margin-left: 0.25rem;
}

.chart-content {
  padding: 1rem;
  transition: all 0.3s ease;
}

.chart-content.collapsed {
  height: 0;
  padding: 0;
  overflow: hidden;
}

.display-toggle {
  display: flex;
  justify-content: flex-end;
  margin-bottom: 1rem;
}

.toggle-group {
  display: inline-flex;
  border-radius: 0.375rem;
  overflow: hidden;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05);
}

.toggle-option {
  padding: 0.5rem 1rem;
  font-size: 0.875rem;
  font-weight: 500;
  color: #4a5568;
  background-color: white;
  border: 1px solid #e2e8f0;
  cursor: pointer;
  transition: all 0.2s ease;
}

.toggle-option:first-child {
  border-right: none;
  border-top-left-radius: 0.375rem;
  border-bottom-left-radius: 0.375rem;
}

.toggle-option:last-child {
  border-top-right-radius: 0.375rem;
  border-bottom-right-radius: 0.375rem;
}

.toggle-option:hover {
  background-color: var(--fi-stone);
}

.toggle-option.active {
  background-color: var(--fi-midnight);
  color: var(--fi-ivory);
  border-color: var(--fi-midnight);
}

.chart-wrapper {
  position: relative;
  width: 100%;
  min-width: 0;
  overflow: hidden;
}

.chart-container {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 300px;
}

.chart-legend {
  margin-top: 1.5rem;
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

.category-group {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.category-header {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.category-items {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 0.75rem;
  padding-left: 1.5rem;
}

.legend-item {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  min-width: 0;
}

.legend-color {
  width: 0.75rem;
  height: 0.75rem;
  border-radius: 50%;
  flex-shrink: 0;
}

.legend-label {
  font-size: 0.875rem;
  color: #4a5568;
  white-space: normal;
  overflow: visible;
  min-width: 0;
  flex: 1;
}

.legend-value {
  font-size: 0.875rem;
  font-weight: 500;
  color: #2d3748;
  white-space: nowrap;
  margin-left: 0.5rem;
}

.category-header .legend-label {
  font-weight: 600;
  font-size: 1rem;
}

.category-header .legend-color {
  width: 1rem;
  height: 1rem;
}

@media (max-width: 768px) {
  .chart-section {
    border-radius: 0.5rem;
  }
  
  .section-header {
    padding: 0.75rem;
  }
  
  .section-title {
    font-size: 1rem;
  }
  
  .chart-content {
    padding: 0.75rem;
  }
  
  .category-items {
    grid-template-columns: 1fr;
  }
  
  .legend-label {
    font-size: 0.8125rem;
  }
  
  .legend-value {
    font-size: 0.8125rem;
  }
  
  .category-header .legend-label {
    font-size: 0.9375rem;
  }
}

@media (prefers-reduced-motion: reduce) {
  .chart-content,
  .toggle-button,
  .toggle-option {
    transition: none;
  }
}

@media (forced-colors: active) {
  .chart-section {
    border: 1px solid CanvasText;
  }
  
  .section-header {
    border-bottom: 1px solid CanvasText;
  }
  
  .toggle-option {
    border: 1px solid CanvasText;
  }
  
  .legend-color {
    border: 1px solid CanvasText;
  }
}

@media (max-width: 600px) {
  .charts-panel {
    padding: 0.5rem;
  }

  .chart-section {
    padding: 0.35rem;
  }

  .section-header,
  .chart-content {
    padding: 0.35rem;
  }

  .card-title, .card-content, .summary-card, .main-category-header, .other-category-header, .subcategory-header, .gov-ops-header, .tax-expenditure-header, .tile-title, .tile-amount, .slider-labels {
    writing-mode: initial !important;
    text-orientation: initial !important;
    transform: none !important;
    display: block !important;
    white-space: normal !important;
    word-break: break-word !important;
  }
}
</style>
