<template>
  <div class="revenue-sliders">
    <details class="revenue-explanation mb-4 bg-gray-50 rounded-lg">
      <summary class="p-3 cursor-pointer text-gray-800 font-medium">
        {{ i18nText('simulator.controls.revenue.summaryTitle', 'About these sliders') }}
      </summary>
      <div class="p-4 pt-2">
        <p class="text-sm text-gray-700 mb-2">
          {{ i18nText('simulator.controls.revenue.summaryBody', 'Each adjustable line starts at 100% of the selected year’s official actual revenue. A relative change scales that collected amount. It is not a statutory tax-rate change, and the exercise holds other fiscal items unchanged.') }}
        </p>
        <p class="text-sm text-gray-700">
          {{ i18nText('simulator.controls.revenue.summaryFooter', 'Pollution pricing proceeds and other revenues stay at the historical actual, including signed amounts. Figures are consolidated federal actuals on the Public Accounts accrual basis.') }}
        </p>
        <p class="text-sm text-gray-700">
          <a
            :href="sourceUrl"
            target="_blank"
            rel="noopener noreferrer"
          >{{ i18nText('simulator.controls.revenue.sourceLink', 'Finance Canada Fiscal Reference Tables, November 2026') }}</a>
        </p>
      </div>
    </details>
    <div
      class="revenue-controls"
      @focusout="debouncedStoreUpdate.flush()"
    >
      <div class="overflow-y-auto pr-2 max-h-[60vh]">
        <div
          v-for="group in revenueGroups"
          :key="group.id"
          class="mb-4"
        >
          <div
            class="group-header"
            @click="toggleGroupExpansion(group.id)"
          >
            <h3 class="text-sm font-medium text-gray-700">
              {{ i18nText(`simulator.controls.revenue.groupTitle.${group.id}`, group.fallback) }}
            </h3>
            <div class="group-total">
              ${{ formatCurrency(group.total, 1) }}B
            </div>
            <div class="toggle-button">
              {{ expandedGroups[group.id] ? i18nText('simulator.controls.common.collapse', 'Collapse') : i18nText('simulator.controls.common.expand', 'Expand') }}
            </div>
          </div>
          <div
            class="group-content"
            :class="{ expanded: expandedGroups[group.id] }"
          >
            <div class="revenue-grid">
              <div
                v-for="source in group.sources"
                :key="source.id"
                class="revenue-tile"
                :style="{ '--tile-color': source.color || '#4299E1' }"
              >
                <div class="tile-header">
                  <div class="tile-title">
                    <span class="material-icons tile-icon">payments</span>
                    {{ localizedName(source.id, 'revenue', source.name) }}
                    <CategoryInfo
                      :name="localizedName(source.id, 'revenue', source.name)"
                      :description="localizedDescription(source.id, 'revenue', source.description || '')"
                      :base-amount="source.base"
                      :current-setting="displayPercent(source)"
                      @show-tooltip="showTooltip"
                      @hide-tooltip="hideTooltip"
                    />
                  </div>
                  <div class="tile-amount">
                    <div class="total-amount">
                      ${{ formatCurrency(source.adjustedAmount, amountDecimals(source.adjustedAmount)) }}B
                      <span
                        v-if="getAdditionalRevenue(source.id) !== 0"
                        :class="{ positive: getAdditionalRevenue(source.id) > 0, negative: getAdditionalRevenue(source.id) < 0 }"
                        style="font-size: 0.9em; margin-left: 4px;"
                      >
                        ({{ getAdditionalRevenue(source.id) > 0 ? '+' : '' }}${{ formatCurrency(getAdditionalRevenue(source.id), 1) }}B)
                      </span>
                    </div>
                    <div class="base-amount">
                      {{ i18nText('simulator.controls.common.base', 'Base:') }} ${{ formatCurrency(source.actualAmount, amountDecimals(source.actualAmount)) }}B
                    </div>
                  </div>
                </div>
                <div class="tile-note">
                  <span>{{ localizedDescription(source.id, 'revenue', source.adjustable ? 'Relative adjustment of the selected year’s official actual.' : 'Fixed historical accounting amount for the selected year.') }}</span>
                </div>
                <div
                  v-if="source.adjustable"
                  class="slider-container"
                >
                  <div class="slider-labels">
                    <span>0%</span>
                    <span class="current-rate">{{ i18nText('simulator.controls.common.current', 'Current:') }} {{ displayPercent(source) }}%</span>
                    <span>200%</span>
                  </div>
                  <input
                    v-model.number="localSliderValues[source.id]"
                    type="range"
                    min="0"
                    max="200"
                    step="1"
                    class="slider-input fi-slider"
                    :aria-label="localizedName(source.id, 'revenue', source.name)"
                    @input="onSliderInput(source.id, localSliderValues[source.id])"
                  >
                  <div class="input-controls">
                    <div class="input-group">
                      <input
                        v-model.number="revenueRates[source.id]"
                        type="number"
                        class="percentage-input fi-input fi-input-numeric"
                        min="0"
                        max="200"
                        step="1"
                        @change="updateRevenuePercent(source.id)"
                      >
                      <span class="input-suffix">%</span>
                    </div>
                    <div class="input-group">
                      <input
                        v-model.number="amountInputs[source.id]"
                        type="number"
                        class="amount-input fi-input fi-input-numeric"
                        step="0.1"
                        @change="updateAmountInput(source.id)"
                      >
                      <span class="input-suffix">B</span>
                    </div>
                  </div>
                </div>
                <div
                  v-else
                  class="fixed-revenue-note"
                >
                  {{ i18nText('simulator.controls.revenue.fixedHistorical', 'Fixed historical amount') }}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
    <div class="revenue-summary">
      <div class="summary-card">
        <div class="summary-title">
          {{ t('simulator.common.totalRevenue') }}
        </div>
        <div class="summary-amount">
          ${{ formatCurrency(budgetStore.totalRevenue, 1) }}B
        </div>
        <div
          v-if="budgetStore.additionalRevenue !== 0"
          class="additional-revenue-total"
        >
          {{ budgetStore.additionalRevenue > 0 ? '+' : '' }}${{ formatCurrency(budgetStore.additionalRevenue, 1) }}B
        </div>
      </div>
    </div>
  </div>
  <Teleport to="body">
    <div
      v-if="activeTooltip"
      class="tooltip-text"
      :style="{ visibility: activeTooltip ? 'visible' : 'hidden', opacity: activeTooltip ? 1 : 0 }"
    >
      {{ activeTooltip }}
    </div>
  </Teleport>
</template>

<script setup>
import { ref, watch, computed } from 'vue';
import CategoryInfo from '@/domains/budget/components/BudgetCategoryInfo.vue';
import { useI18n, getCategoryName, getCategoryDescription } from '@/i18n';
import debounce from 'lodash.debounce';
import { useBudgetSimulatorStore } from '../store/budgetSimulator';
import { federalActuals } from '../data/fiscalModel.js';

const budgetStore = useBudgetSimulatorStore();
const { t } = useI18n();
const sourceUrl = federalActuals.sources.revenueAndDebt;

const localizedName = (id, type = 'revenue', fallback = '') => getCategoryName(id, type) || fallback || id;
const localizedDescription = (id, type = 'revenue', fallback = '') => getCategoryDescription(id, type) || fallback;
const i18nText = (key, fallback = '') => {
  const value = t(key);
  return value == key ? fallback : value;
};
const activeTooltip = ref('');
const expandedGroups = ref({ incomeTaxes: true, consumptionTaxes: true, otherRevenues: true });
const revenueRates = ref({});
const localSliderValues = ref({});
const amountInputs = ref({});

const revenueGroups = computed(() => {
  const groups = [
    { id: 'incomeTaxes', fallback: 'Income Taxes', sources: [] },
    { id: 'consumptionTaxes', fallback: 'Consumption Taxes', sources: [] },
    { id: 'otherRevenues', fallback: 'Other Revenue Sources', sources: [] },
  ];
  for (const source of Object.values(budgetStore.revenueSources)) {
    const group = groups.find(item => item.id === source.group) || groups[2];
    group.sources.push(source);
  }
  return groups.map(group => ({
    ...group,
    total: group.sources.reduce((sum, source) => sum + (Number(source.adjustedAmount) || 0), 0),
  }));
});

function displayPercent(source) {
  return Math.round((Number(source.rate) || 0) * 1000) / 10;
}
function amountDecimals(value) {
  return Math.abs(Number(value) || 0) < 0.05 ? 3 : 1;
}
function showTooltip(text) { activeTooltip.value = text; }
function hideTooltip() { activeTooltip.value = ''; }
function toggleGroupExpansion(groupName) { expandedGroups.value[groupName] = !expandedGroups.value[groupName]; }

for (const id of Object.keys(budgetStore.revenueSources)) {
  watch([
    () => budgetStore.revenueSources[id]?.rate,
    () => budgetStore.revenueSources[id]?.amount,
    () => budgetStore.currentYear,
  ], () => syncInputs(id), { immediate: true });
}
watch(() => Object.keys(budgetStore.revenueSources).join(','), () => {
  for (const id of Object.keys(budgetStore.revenueSources)) syncInputs(id);
});

function syncInputs(id) {
  const source = budgetStore.revenueSources[id];
  if (!source) return;
  const percent = displayPercent(source);
  revenueRates.value[id] = percent;
  localSliderValues.value[id] = percent;
  amountInputs.value[id] = Number(formatCurrency(source.adjustedAmount, amountDecimals(source.adjustedAmount)));
}

const debouncedStoreUpdate = debounce((sourceId, percent) => {
  budgetStore.updateRevenueRate(sourceId, Number(percent) / 100);
}, 150);

function onSliderInput(sourceId, value) {
  debouncedStoreUpdate(sourceId, value);
}
function updateRevenuePercent(sourceId) {
  budgetStore.updateRevenueRate(sourceId, Number(revenueRates.value[sourceId]) / 100);
  syncInputs(sourceId);
}
function updateAmountInput(sourceId) {
  const source = budgetStore.revenueSources[sourceId];
  if (!source || !source.base) return;
  const factor = amountInputs.value[sourceId] / source.base;
  revenueRates.value[sourceId] = Math.max(0, Math.min(200, factor * 100));
  updateRevenuePercent(sourceId);
}
const getAdditionalRevenue = (sourceId) => {
  const source = budgetStore.revenueSources[sourceId];
  if (!source) return 0;
  return Math.round((source.adjustedAmount - source.actualAmount) * 1000) / 1000;
};
function formatCurrency(value, decimals = 1) {
  const rounded = Math.round(value * Math.pow(10, decimals)) / Math.pow(10, decimals);
  const formatted = Math.abs(rounded).toFixed(decimals);
  return rounded < 0 ? `-${formatted}` : formatted;
}
</script>

<style scoped>
.revenue-sliders {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
  padding: 1.5rem;
  background: rgba(255, 255, 255, 0.9);
  border-radius: 1rem;
  box-shadow: 
    0 10px 20px rgba(0, 0, 0, 0.19),
    0 6px 6px rgba(0, 0, 0, 0.23);
  backdrop-filter: blur(10px);
  transform: translateZ(0);
  transition: all 0.3s ease;
  will-change: transform, box-shadow;
  contain: content;
}

.revenue-sliders:hover {
  transform: translateY(-5px) translateZ(0);
  box-shadow: 
    0 15px 30px rgba(0, 0, 0, 0.25),
    0 10px 10px rgba(0, 0, 0, 0.22);
}

.slider-group {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  padding: 1.25rem;
  background: white;
  border-radius: 0.75rem;
  box-shadow: 
    0 4px 6px rgba(0, 0, 0, 0.1),
    0 2px 4px rgba(0, 0, 0, 0.06);
  transform: translateZ(0);
  transition: all 0.3s ease;
  will-change: transform, box-shadow;
}

.slider-group:hover {
  transform: translateY(-2px) translateZ(0);
  box-shadow: 
    0 6px 8px rgba(0, 0, 0, 0.12),
    0 3px 6px rgba(0, 0, 0, 0.1);
}

.slider-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
}

.slider-title {
  font-size: 0.85rem;
  font-weight: 600;
  color: #2d3748;
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.slider-title .material-icons {
  color: #4299e1;
}

.slider-value {
  font-size: 1.25rem;
  font-weight: 700;
  color: #2d3748;
}

.slider-container {
  padding: 0.5rem 1.25rem 0.5rem 1.25rem;
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  min-width: 0;
  align-items: center;
}
.slider {
  max-width: 280px;
  width: 100%;
  margin: 0 auto;
  display: block;
}

.slider-input {
  width: 100%;
  height: 0.5rem;
  -webkit-appearance: none;
  appearance: none;
  background: #e2e8f0;
  border-radius: 0.25rem;
  outline: none;
  transform: translateZ(0);
  will-change: transform;
}

.slider-input::-webkit-slider-thumb {
  -webkit-appearance: none;
  appearance: none;
  width: 1.25rem;
  height: 1.25rem;
  background: #4299e1;
  border-radius: 50%;
  cursor: pointer;
  box-shadow: 
    0 2px 4px rgba(0, 0, 0, 0.1),
    0 1px 2px rgba(0, 0, 0, 0.06);
  transition: all 0.3s ease;
  will-change: transform, box-shadow;
}

.slider-input::-webkit-slider-thumb:hover {
  transform: scale(1.1) translateZ(0);
  box-shadow: 
    0 4px 6px rgba(0, 0, 0, 0.12),
    0 2px 4px rgba(0, 0, 0, 0.1);
}

.slider-input::-moz-range-thumb {
  width: 1.25rem;
  height: 1.25rem;
  background: #4299e1;
  border: none;
  border-radius: 50%;
  cursor: pointer;
  box-shadow: 
    0 2px 4px rgba(0, 0, 0, 0.1),
    0 1px 2px rgba(0, 0, 0, 0.06);
  transition: all 0.3s ease;
  will-change: transform, box-shadow;
}

.slider-input::-moz-range-thumb:hover {
  transform: scale(1.1) translateZ(0);
  box-shadow: 
    0 4px 6px rgba(0, 0, 0, 0.12),
    0 2px 4px rgba(0, 0, 0, 0.1);
}

.slider-labels {
  font-size: 0.675rem;
  margin-top: 0.5rem;
  margin-bottom: 0.5rem;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 1.36rem;
  color: #4a5568;
}
.current-rate {
  min-width: 170px;
  text-align: center;
  display: inline-block;
}
.slider-description {
  font-size: 0.875rem;
  color: #4a5568;
  line-height: 1.5;
  margin-top: 0.5rem;
}

/* Responsive Design */
@container (max-width: 768px) {
  .revenue-sliders {
    padding: 1rem;
  }
  
  .slider-group {
    padding: 1rem;
  }
  
  .slider-title {
    font-size: 1rem;
  }
  
  .slider-value {
    font-size: 1.125rem;
  }
}

@container (max-width: 480px) {
  .revenue-sliders {
    padding: 0.75rem;
  }
  
  .slider-group {
    padding: 0.75rem;
  }
  
  .slider-header {
    flex-direction: column;
    align-items: flex-start;
  }
  
  .slider-value {
    text-align: left;
  }
  
  .slider-labels {
    font-size: 0.75rem;
  }
}

/* Touch Device Optimizations */
@media (hover: none) {
  .revenue-sliders:hover,
  .slider-group:hover {
    transform: none;
  }
  
  .revenue-sliders:active,
  .slider-group:active {
    transform: translateY(-2px) translateZ(0);
  }
  
  .slider-input::-webkit-slider-thumb:hover,
  .slider-input::-moz-range-thumb:hover {
    transform: none;
  }
  
  .slider-input::-webkit-slider-thumb:active,
  .slider-input::-moz-range-thumb:active {
    transform: scale(1.1) translateZ(0);
  }
}

/* Reduced Motion */
@media (prefers-reduced-motion: reduce) {
  .revenue-sliders,
  .slider-group,
  .slider-input::-webkit-slider-thumb,
  .slider-input::-moz-range-thumb {
    transition: none;
    transform: none !important;
  }
}

/* High Contrast Mode */
@media (forced-colors: active) {
  .revenue-sliders,
  .slider-group {
    border: 2px solid CanvasText;
  }
  
  .slider-title .material-icons {
    border: 2px solid CanvasText;
  }
  
  .slider-input {
    border: 2px solid CanvasText;
  }
  
  .slider-input::-webkit-slider-thumb,
  .slider-input::-moz-range-thumb {
    border: 2px solid CanvasText;
  }
}

/* Print Styles */
@media print {
  .revenue-sliders {
    box-shadow: none;
    border: 1px solid #000;
  }
  
  .slider-group {
    break-inside: avoid;
    box-shadow: none;
    border: 1px solid #000;
  }
  
  .slider-input {
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
}

.group-content > .grid {
  grid-template-columns: repeat(auto-fit, minmax(290px, 1fr));
  gap: 1.5rem;
}

.revenue-tile {
  background: white;
  border-radius: 0.75rem;
  box-shadow: 0 4px 12px rgba(0,0,0,0.10), 0 1.5px 4px rgba(0,0,0,0.08);
  border: 1.5px solid #e2e8f0;
  overflow: hidden;
  position: relative;
  display: flex;
  flex-direction: column;
  min-height: 220px;
  transition: box-shadow 0.25s, transform 0.25s;
  will-change: transform, box-shadow;
  word-break: break-word;
}
.revenue-tile::before {
  content: '';
  display: block;
  height: 6px;
  width: 100%;
  background: var(--tile-color, #4299E1);
  position: absolute;
  top: 0;
  left: 0;
  border-top-left-radius: 0.75rem;
  border-top-right-radius: 0.75rem;
}
.revenue-tile:hover {
  box-shadow: 0 10px 24px rgba(66,99,235,0.13), 0 4px 12px rgba(0,0,0,0.13);
  transform: translateY(-4px) scale(1.025) translateZ(10px);
  border-color: var(--tile-color, #4299E1);
}
.tile-header {
  padding: 1rem 1.25rem 0.5rem 1.25rem;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  min-width: 0;
}
.tile-title, .tile-amount, .tile-note, .tax-expenditure-note {
  word-break: break-word;
  white-space: normal;
}
.tile-title {
  font-size: 0.85rem;
  font-weight: 600;
  color: #2d3748;
  margin-bottom: 0.25rem;
}
.tile-amount {
  font-size: 0.78rem;
  font-weight: 500;
  color: #374151;
  display: flex;
  flex-direction: column;
  gap: 0.15rem;
  min-width: 0;
}
.tile-note, .tax-expenditure-note {
  padding: 0.35rem 0.8rem 0 0.8rem;
  font-size: 0.69rem;
  color: #4a5568;
  opacity: 0.95;
}
.percentage-input, .amount-input {
  width: 60px;
  padding: 0.25rem 0.5rem;
  font-size: 0.75rem;
  border-radius: 0.25rem;
}
.input-group {
  max-width: 70px;
}
.input-controls {
  gap: 0.25rem;
  max-width: 150px;
}

@media (max-width: 600px) {
  .card-title, .card-content, .summary-card, .main-category-header, .other-category-header, .subcategory-header, .gov-ops-header, .tax-expenditure-header, .tile-title, .tile-amount, .slider-labels {
    writing-mode: initial !important;
    text-orientation: initial !important;
    transform: none !important;
    display: block !important;
    white-space: normal !important;
    word-break: break-word !important;
  }
}

.additional-revenue {
  font-size: 0.875rem;
  margin-top: 0.25rem;
}

.additional-revenue.positive {
  color: #059669; /* green-600 */
}

.additional-revenue.negative {
  color: #DC2626; /* red-600 */
}

.tax-expenditure-impact {
  font-size: 0.875rem;
  margin-top: 0.25rem;
}

.impact-value.positive {
  color: #059669; /* green-600 */
}

.impact-value.negative {
  color: #DC2626; /* red-600 */
}

.tooltip-text {
  visibility: hidden;
  width: 250px;
  background-color: #2d3748;
  color: #fff;
  text-align: left;
  border-radius: 6px;
  padding: 8px 12px;
  position: fixed;
  z-index: 1000;
  bottom: 20px;
  left: 20px;
  opacity: 0;
  transition: opacity 0.3s;
  font-size: 0.85rem;
  pointer-events: none;
  box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
}

/* ======================== */
/* Square card + compact UI */
/* ======================== */

/* Match spending grid density */
/* Dedicated grid like spending */
.revenue-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 0.75rem;
}

/* Match spending card chrome */
.revenue-tile {
  background: #fbfcfd;
  border: 1px solid #e6edf3;
  border-radius: 10px;
  overflow: hidden;
  box-shadow: 0 1px 2px rgba(16, 24, 40, 0.04);
  transition: background-color 0.2s ease, box-shadow 0.2s ease, transform 0.2s ease, border-color 0.2s ease;
  min-height: auto;
  position: relative;
}

/* Thin accent bar using tile color */
.revenue-tile::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 3px;
  background: var(--tile-color, #4098d7);
}

.revenue-tile:hover {
  transform: translateY(-1px);
  box-shadow:
    0 8px 16px rgba(16, 24, 40, 0.08);
  border-color: var(--tile-color, #4098d7);
}

/* Header styling similar to spending headers */
.tile-header {
  background-color: #f8fafc;
  padding: 0.55rem 0.8rem; /* tighter */
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.tile-title {
  margin: 0;
  font-size: 0.95rem;
  font-weight: 650;
  letter-spacing: 0.2px;
  color: #0f172a;
  display: flex;
  align-items: center;
  gap: 6px;
}
.tile-icon {
  font-size: 18px;
  color: #64748b;
}

.tile-amount {
  font-size: 0.83rem;
  color: #4a5568;
}

/* Compact slider row: labels full width, slider left, inputs right */
.slider-container {
  padding: 0.7rem; /* tighter */
  display: grid;
  grid-template-columns: 1fr auto;
  grid-template-rows: auto auto;
  align-items: center;
  gap: 0.75rem 0.75rem;
}

.slider-labels { grid-column: 1 / -1; }

/* Tighten inputs */
.input-controls {
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: min-content;
  column-gap: 0.5rem;
  align-items: center;
}

.percentage-input, .amount-input {
  width: 56px;
  padding: 0.25rem 0.4rem;
  font-size: 0.75rem;
  border-radius: 0.25rem;
}

.input-group { max-width: 64px; }

/* Clamp long notes to 3 lines like spending */
.tile-note > span {
  display: -webkit-box;
  -webkit-line-clamp: 3;
  line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

/* Make slider style override global gradient styles */
input.slider-input[type="range"] {
  width: 100%;
  height: 6px;
  -webkit-appearance: none;
  appearance: none;
  background: linear-gradient(180deg, #e9eef4, #e5ebf1);
  border-radius: 6px;
  outline: none;
}

input.slider-input[type="range"]::-webkit-slider-thumb {
  -webkit-appearance: none;
  appearance: none;
  width: 16px;
  height: 16px;
  background: #4098d7;
  border-radius: 50%;
  box-shadow: 0 1px 3px rgba(0,0,0,0.18), 0 0 0 2px #fff inset;
  cursor: pointer;
  transition: transform 0.15s ease, box-shadow 0.15s ease;
}

input.slider-input[type="range"]::-webkit-slider-thumb:hover {
  transform: scale(1.06);
  box-shadow: 0 2px 6px rgba(0,0,0,0.18);
}

input.slider-input[type="range"]::-moz-range-thumb {
  width: 16px;
  height: 16px;
  background: #4098d7;
  border: none;
  border-radius: 50%;
  box-shadow: 0 1px 3px rgba(0,0,0,0.18);
  cursor: pointer;
  transition: transform 0.15s ease, box-shadow 0.15s ease;
}

input.slider-input[type="range"]::-moz-range-thumb:hover {
  transform: scale(1.06);
  box-shadow: 0 2px 6px rgba(0,0,0,0.18);
}

@media (max-width: 600px) {
  .slider-labels { margin-bottom: 0.25rem; }
  .slider-container {
    grid-template-columns: 1fr;
    grid-template-rows: auto auto auto;
  }
  .input-controls {
    grid-column: 1;
    justify-self: start;
    grid-auto-flow: column;
    column-gap: 0.5rem;
  }
}
</style>
