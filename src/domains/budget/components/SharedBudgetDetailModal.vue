<template>
  <teleport to="body">
    <transition
      name="modal"
      appear
    >
      <div
        v-if="modelValue"
        class="shared-budget-modal"
        aria-modal="true"
        role="dialog"
        tabindex="-1"
      >
        <!-- Modal Backdrop -->
        <div
          class="modal-backdrop"
          @click="$emit('update:modelValue', false)"
        />

        <!-- Modal Container -->
        <div class="modal-container">
          <!-- Modal Header with optional party color styling -->
          <div
            class="modal-header"
            :style="partyHeaderStyle"
          >
            <h2 class="modal-title">
              {{ budgetData?.title || t('simulator.sharedBudgetDetailModal.title') }}
              <span v-if="budgetData"> · {{ budgetData.fiscalYear }}</span>
            </h2>
            <button
              class="close-button fi-button fi-button--icon fi-button--ghost"
              :aria-label="t('simulator.sharedBudgetDetailModal.ariaLabels.closeModal', 'Close modal')"
              @click="$emit('update:modelValue', false)"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                class="h-5 w-5"
                viewBox="0 0 20 20"
                fill="currentColor"
              >
                <path
                  fill-rule="evenodd"
                  d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                  clip-rule="evenodd"
                />
              </svg>
            </button>
          </div>

          <!-- Modal Body -->
          <div
            v-if="!budgetData"
            class="modal-body"
            role="alert"
          >
            {{ t('simulator.sharedBudgetDetailModal.invalid') }}
          </div>
          <div
            v-else
            class="modal-body"
          >
            <div class="budget-summary metrics-grid">
              <div
                class="metric-card"
                :class="budgetData.surplus >= 0 ? 'positive' : 'negative'"
              >
                <div class="metric-icon">
                  <span class="material-icons">{{ budgetData.surplus >= 0 ? 'trending_up' : 'trending_down' }}</span>
                </div>
                <div class="metric-content">
                  <div class="metric-label">
                    {{ budgetData.surplus >= 0 ? t('simulator.sharedBudgetDetailModal.metrics.surplus') : t('simulator.sharedBudgetDetailModal.metrics.deficit') }}
                  </div>
                  <div class="metric-value">
                    {{ budgetData.surplus >= 0 ? '+' : '' }}${{ formatCurrency(Math.abs(budgetData.surplus)) }}B
                  </div>
                </div>
              </div>

              <div class="metric-card">
                <div class="metric-icon">
                  <span class="material-icons">payments</span>
                </div>
                <div class="metric-content">
                  <div class="metric-label">
                    {{ t('simulator.sharedBudgetDetailModal.metrics.revenue') }}
                  </div>
                  <div class="metric-value">
                    ${{ formatCurrency(budgetData.revenue) }}B
                  </div>
                </div>
              </div>
              <div class="metric-card">
                <div class="metric-icon">
                  <span class="material-icons">trending_down</span>
                </div>
                <div class="metric-content">
                  <div class="metric-label">
                    {{ t('simulator.results.tabs.spending') }}
                  </div>
                  <div class="metric-value">
                    ${{ formatCurrency(budgetData.spending) }}B
                  </div>
                </div>
              </div>

              <div class="metric-card">
                <div class="metric-icon">
                  <span class="material-icons">account_balance</span>
                </div>
                <div class="metric-content">
                  <div class="metric-label">
                    {{ t('simulator.sharedBudgetDetailModal.metrics.closingDebt', 'Closing accumulated deficit') }}
                  </div>
                  <div class="metric-value">
                    ${{ Number(budgetData.debt).toFixed(1) }}B
                  </div>
                </div>
              </div>
            </div>

            <!-- Party Budget Description & Highlights (if available) -->
            <div
              v-if="budgetData.description || budgetData.highlights?.length"
              class="budget-highlights-section"
            >
              <div
                v-if="budgetData.description"
                class="budget-description"
              >
                <p>{{ budgetData.description }}</p>
              </div>

              <div
                v-if="budgetData.highlights?.length"
                class="budget-highlights"
              >
                <h3 class="highlights-title">
                  {{ t('simulator.sharedBudgetDetailModal.highlights.title') }}
                </h3>
                <ul class="highlights-list">
                  <li
                    v-for="(highlight, index) in budgetData.highlights"
                    :key="index"
                    class="highlight-item"
                  >
                    <span class="highlight-bullet">•</span>
                    <span class="highlight-text">{{ highlight }}</span>
                  </li>
                </ul>
              </div>
            </div>

            <div
              v-if="budgetData?.projection?.present"
              class="projection-share-preview"
            >
              <p class="projection-share-note">
                {{ t('simulator.referenceProjection.sharedPlan', 'This link includes an illustrative projection plan. Published forecast totals are not taken from the URL.') }}
              </p>
              <p class="projection-share-note">
                {{ budgetData.projection.plan.interestMode === 'incrementalProxy'
                  ? t('simulator.referenceProjection.proxyLimitation', 'The optional incremental interest proxy is an illustrative sensitivity. Existing public debt charges stay on the published path. Only opening cumulative incremental debt bears the published 10-year rate. There is no same-year feedback, and maturity structure is omitted.')
                  : t('simulator.referenceProjection.interestNote', 'Additional borrowing interest is not included. Public debt charges follow the published path.') }}
              </p>
              <table class="shared-projection-table">
                <thead>
                  <tr>
                    <th>{{ t('simulator.referenceProjection.fiscalYear', 'Fiscal year') }}</th>
                    <th>{{ t('simulator.referenceProjection.kind', 'Kind') }}</th>
                    <th>{{ t('simulator.referenceProjection.balance', 'Balance') }}</th>
                    <th>{{ t('simulator.referenceProjection.debt', 'Closing debt') }}</th>
                    <th>{{ t('simulator.referenceProjection.ratio', 'Debt/GDP') }}</th>
                  </tr>
                </thead>
                <tbody>
                  <tr
                    v-for="year in sharedProjectionYears"
                    :key="year.fiscalYearEnd"
                  >
                    <td>{{ year.fiscalYearEnd - 1 }}-{{ String(year.fiscalYearEnd).slice(-2) }}</td>
                    <td>{{ year.kind === 'illustrativePlan' ? t('simulator.referenceProjection.planTitle', 'Illustrative plan') : t('simulator.referenceProjection.forecastTitle', 'Published forecast') }}</td>
                    <td>{{ year.signedBalance >= 0 ? t('simulator.referenceProjection.surplus', 'Surplus') : t('simulator.referenceProjection.deficit', 'Deficit') }} ${{ Math.abs(year.signedBalance).toFixed(1) }}B</td>
                    <td>${{ year.closingFederalDebt.toFixed(1) }}B</td>
                    <td>{{ year.debtToGdpPercent.toFixed(1) }}%</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <!-- Sentiment Analysis Section -->
            <div
              v-if="FEATURES.SENTIMENT"
              class="sentiment-section"
            >
              <h3 class="section-title">
                {{ t('simulator.sharedBudgetDetailModal.sentiment.title') }}
              </h3>

              <!-- Positive Segments -->
              <div
                v-if="budgetData.positiveSegments.length > 0"
                class="sentiment-group"
              >
                <div class="sentiment-header positive">
                  <span class="material-icons">trending_up</span>
                  <h4>{{ t('simulator.sharedBudgetDetailModal.sentiment.mostPositive') }}</h4>
                </div>
                <div class="segments-grid">
                  <div
                    v-for="segment in budgetData.positiveSegments"
                    :key="segment.name"
                    class="segment-card positive"
                  >
                    <div class="segment-score">
                      +{{ formatSegmentScore(segment.score) }}
                    </div>
                    <div class="segment-name">
                      {{ segment.name }}
                    </div>
                  </div>
                </div>
              </div>

              <!-- Negative Segments -->
              <div
                v-if="budgetData.negativeSegments.length > 0"
                class="sentiment-group"
              >
                <div class="sentiment-header negative">
                  <span class="material-icons">trending_down</span>
                  <h4>{{ t('simulator.sharedBudgetDetailModal.sentiment.mostNegative') }}</h4>
                </div>
                <div class="segments-grid">
                  <div
                    v-for="segment in budgetData.negativeSegments"
                    :key="segment.name"
                    class="segment-card negative"
                  >
                    <div class="segment-score">
                      {{ formatSegmentScore(segment.score) }}
                    </div>
                    <div class="segment-name">
                      {{ segment.name }}
                    </div>
                  </div>
                </div>
              </div>

              <div
                v-if="budgetData.positiveSegments.length === 0 && budgetData.negativeSegments.length === 0"
                class="no-data-message"
              >
                {{ t('simulator.sharedBudgetDetailModal.sentiment.noData') }}
              </div>
            </div>
            <p
              v-else
              class="no-data-message"
            >
              {{ t('simulator.featureUnavailable.message') }}
            </p>

            <!-- Badges Section -->
            <div
              v-if="FEATURES.BADGES"
              class="badges-section"
            >
              <h3 class="section-title">
                {{ t('simulator.sharedBudgetDetailModal.badges.title') }}
              </h3>

              <div
                v-if="budgetData.badges.length > 0"
                class="badges-grid"
              >
                <div
                  v-for="badge in budgetData.badges"
                  :key="badge.name"
                  class="badge-card"
                >
                  <div class="badge-icon">
                    {{ badge.icon }}
                  </div>
                  <div class="badge-content">
                    <div class="badge-name">
                      {{ badge.name }}
                    </div>
                    <div class="badge-description">
                      {{ badge.explanation || t('simulator.sharedBudgetDetailModal.badges.fallbackDescription') }}
                    </div>
                  </div>
                </div>
              </div>

              <div
                v-if="budgetData.badges.length === 0"
                class="no-data-message"
              >
                {{ t('simulator.sharedBudgetDetailModal.badges.noBadges') }}
              </div>
            </div>
          </div>
          <!-- Action Buttons -->
          <div
            v-if="errorMessage"
            class="error-message"
          >
            {{ errorMessage }}
          </div>
          <div class="action-buttons">
            <button
              v-if="budgetData"
              class="apply-button fi-button"
              @click="applyBudget"
            >
              <span class="material-icons">play_arrow</span>
              {{ t('simulator.sharedBudgetDetailModal.buttons.apply') }}
            </button>
            <button
              class="cancel-button fi-button fi-button--outline"
              @click="$emit('update:modelValue', false)"
            >
              {{ t('simulator.sharedBudgetDetailModal.buttons.createCustom') }}
            </button>
          </div>
        </div>
      </div>
    </transition>
  </teleport>
</template>

<script setup>
import { computed, ref } from 'vue';
import { handleError } from '@/utils/errorHandler.js';
import { useI18n } from '@/i18n';
import { FEATURES } from '@/features.js';
import economicReference from '@/domains/budget/data/economicReference2026.json';
import { projectReference } from '@/domains/budget/utils/referenceProjection.js';

const { t } = useI18n();

const props = defineProps({
  modelValue: {
    type: Boolean,
    default: false
  },
  budgetData: {
    type: Object,
    default: null
  }
});

// Create a dynamic style for the header based on party color
const sharedProjectionYears = computed(() => {
  if (!props.budgetData?.projection?.present) return [];
  return projectReference(economicReference, props.budgetData.projection.plan);
});

const partyHeaderStyle = computed(() => {
  if (props.budgetData?.partyColor) {
    return {
      background: `linear-gradient(135deg, ${props.budgetData.partyColor}, ${lightenColor(props.budgetData.partyColor, 20)})`,
      color: '#ffffff'
    };
  }
  return {};
});

// Helper function to lighten a color for the gradient
function lightenColor(color, percent) {
  const num = parseInt(color.replace("#", ""), 16);
  const amt = Math.round(2.55 * percent);
  const R = (num >> 16) + amt;
  const G = (num >> 8 & 0x00FF) + amt;
  const B = (num & 0x0000FF) + amt;
  return "#" + (0x1000000 + (R < 255 ? R < 1 ? 0 : R : 255) * 0x10000 +
    (G < 255 ? G < 1 ? 0 : G : 255) * 0x100 +
    (B < 255 ? B < 1 ? 0 : B : 255)).toString(16).slice(1);
}

// Format currency for display
function formatCurrency(value) {
  if (value === undefined || value === null || isNaN(value)) {
    return '0.0';
  }
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(value);
  }

// Format segment score for display
function formatSegmentScore(score) {
  return Math.abs(score).toFixed(1);
}

const emit = defineEmits(['update:modelValue', 'apply-budget']);

// Removed unused budgetStore variable

const errorMessage = ref('');

// Apply the shared budget to the simulator
const applyBudget = () => {
  try {
    // Emit event to parent component to handle the budget application
    emit('apply-budget', props.budgetData);
  } catch (error) {
    handleError(error, (msg) => errorMessage.value = msg);
  }
};
</script>

<style scoped>
/* Modal Styles */
.shared-budget-modal {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 9999;
}

.modal-backdrop {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-color: rgba(0, 0, 0, 0.5);
  backdrop-filter: blur(4px);
}

.modal-container {
  position: relative;
  width: 90%;
  max-width: 800px;
  max-height: 90vh;
  background-color: white;
  border-radius: 12px;
  box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04);
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1.25rem 1.5rem;
  background: linear-gradient(135deg, #4f46e5, #7c3aed);
  color: white;
}

.modal-title {
  font-size: 1.5rem;
  font-weight: 600;
  margin: 0;
}

.close-button {
  background: transparent;
  border: none;
  color: white;
  width: 2rem;
  height: 2rem;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background-color 0.2s;
}

.close-button:hover {
  background-color: rgba(255, 255, 255, 0.2);
}

.modal-body {
  padding: 1.5rem;
  overflow-y: auto;
  max-height: calc(90vh - 4rem);
}

/* Section Styles */
.section-title {
  font-size: 1.25rem;
  font-weight: 600;
  margin-bottom: 1rem;
  color: #1a202c;
}

/* Budget Summary Styles */
.budget-summary {
  margin-bottom: 2rem;
}

.metrics-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 1rem;
}

.metric-card {
  background-color: #f7fafc;
  border-radius: 8px;
  padding: 1rem;
  display: flex;
  align-items: center;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
  transition: transform 0.2s, box-shadow 0.2s;
}

.metric-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
}

.metric-card.positive {
  background-color: #f0fff4;
  border-left: 4px solid #48bb78;
}

.metric-card.negative {
  background-color: #fff5f5;
  border-left: 4px solid #f56565;
}

.metric-icon {
  margin-right: 1rem;
  width: 2.5rem;
  height: 2.5rem;
  background-color: #e2e8f0;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.metric-card.positive .metric-icon {
  background-color: #c6f6d5;
  color: #38a169;
}

.metric-card.negative .metric-icon {
  background-color: #fed7d7;
  color: #e53e3e;
}

.metric-content {
  flex: 1;
}

.metric-label {
  font-size: 0.875rem;
  color: #4a5568;
  margin-bottom: 0.25rem;
}

.metric-value {
  font-size: 1.25rem;
  font-weight: 600;
  color: #1a202c;
}

.metric-card.positive .metric-value {
  color: #38a169;
}

.metric-card.negative .metric-value {
  color: #e53e3e;
}

/* Sentiment Section Styles */
.sentiment-section {
  margin-bottom: 2rem;
}

.sentiment-group {
  margin-bottom: 1.5rem;
}

.sentiment-header {
  display: flex;
  align-items: center;
  margin-bottom: 0.75rem;
}

.sentiment-header.positive {
  color: #38a169;
}

.sentiment-header.negative {
  color: #e53e3e;
}

.sentiment-header .material-icons {
  margin-right: 0.5rem;
}

.sentiment-header h4 {
  font-size: 1.125rem;
  font-weight: 500;
  margin: 0;
}

.segments-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
  gap: 0.75rem;
}

.segment-card {
  padding: 0.75rem;
  border-radius: 6px;
  display: flex;
  align-items: center;
}

.segment-card.positive {
  background-color: #f0fff4;
  border: 1px solid #c6f6d5;
}

.segment-card.negative {
  background-color: #fff5f5;
  border: 1px solid #fed7d7;
}

.segment-score {
  font-weight: 600;
  margin-right: 0.75rem;
  min-width: 3rem;
  text-align: center;
}

.segment-card.positive .segment-score {
  color: #38a169;
}

.segment-card.negative .segment-score {
  color: #e53e3e;
}

.segment-name {
  font-size: 0.875rem;
  color: #4a5568;
}

/* Badges Section Styles */
.badges-section {
  margin-bottom: 2rem;
}

.badges-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
  gap: 1rem;
}

.badge-card {
  background-color: #f7fafc;
  border-radius: 8px;
  padding: 1rem;
  display: flex;
  align-items: flex-start;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
  transition: transform 0.2s, box-shadow 0.2s;
}

.badge-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
}

.badge-icon {
  font-size: 2rem;
  margin-right: 1rem;
}

.badge-content {
  flex: 1;
}

.badge-name {
  font-weight: 600;
  margin-bottom: 0.25rem;
  color: #1a202c;
}

.badge-description {
  font-size: 0.875rem;
  color: #4a5568;
}

/* Action Buttons Styles */
.action-buttons {
  display: flex;
  flex-wrap: wrap;
  gap: 1rem;
  justify-content: center;
  padding: 1rem;
}

.apply-button {
  padding: 0.75rem 1.5rem;
  background: linear-gradient(135deg, #4f46e5, #7c3aed);
  color: white;
  border: none;
  border-radius: 8px;
  font-weight: 600;
  display: flex;
  align-items: center;
  cursor: pointer;
  transition: transform 0.2s, box-shadow 0.2s;
}

.apply-button:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
}

.apply-button .material-icons {
  margin-right: 0.5rem;
}

.cancel-button {
  padding: 0.75rem 1.5rem;
  background-color: #e2e8f0;
  color: #4a5568;
  border: none;
  border-radius: 8px;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 0.2s;
}

.cancel-button:hover {
  background-color: #cbd5e0;
}

.no-data-message {
  text-align: center;
  padding: 1.5rem;
  color: #718096;
  font-style: italic;
  background-color: #f7fafc;
  border-radius: 8px;
}

.projection-share-preview {
  display: grid;
  gap: 8px;
  margin: 0 0 1.5rem;
}
.projection-share-note {
  margin: 0;
  color: #4b5563;
  line-height: 1.5;
}
.shared-projection-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.875rem;
}
.shared-projection-table th,
.shared-projection-table td {
  padding: 8px 10px;
  text-align: left;
  border-bottom: 1px solid #e5e7eb;
}

/* Budget Highlights Styles */
.budget-highlights-section {
  background-color: #f8fafc;
  border-radius: 8px;
  padding: 1.25rem;
  margin: 1.5rem 0;
  border-left: 4px solid #4f46e5;
}

.budget-description {
  font-size: 0.95rem;
  line-height: 1.5;
  color: #4b5563;
  margin-bottom: 1rem;
}

.highlights-title {
  font-size: 1.1rem;
  font-weight: 600;
  color: #1f2937;
  margin-bottom: 0.75rem;
}

.highlights-list {
  padding-left: 0.25rem;
  list-style-type: none;
}

.highlight-item {
  display: flex;
  align-items: flex-start;
  margin-bottom: 0.5rem;
}

.highlight-bullet {
  color: #4f46e5;
  font-size: 1.25rem;
  margin-right: 0.5rem;
  line-height: 1.2;
}

.highlight-text {
  font-size: 0.95rem;
  line-height: 1.4;
  color: #374151;
}

/* Animation */
.modal-enter-active,
.modal-leave-active {
  transition: opacity 0.3s, transform 0.3s;
}

.modal-enter-from,
.modal-leave-to {
  opacity: 0;
  transform: scale(0.95);
}

/* Dark Mode Support */
@media (prefers-color-scheme: dark) {
  .modal-container {
    background-color: #1a202c;
  }

  .section-title {
    color: #e2e8f0;
  }

  .metric-card {
    background-color: #2d3748;
  }

  .metric-card.positive {
    background-color: rgba(56, 161, 105, 0.2);
  }

  .metric-card.negative {
    background-color: rgba(229, 62, 62, 0.2);
  }

  .metric-label {
    color: #a0aec0;
  }

  .metric-value {
    color: #e2e8f0;
  }

  .segment-card {
    background-color: #2d3748;
    border-color: #4a5568;
  }

  .segment-card.positive {
    background-color: rgba(56, 161, 105, 0.2);
    border-color: rgba(56, 161, 105, 0.4);
  }

  .segment-card.negative {
    background-color: rgba(229, 62, 62, 0.2);
    border-color: rgba(229, 62, 62, 0.4);
  }

  .segment-name {
    color: #a0aec0;
  }

  .badge-card {
    background-color: #2d3748;
  }

  .badge-name {
    color: #e2e8f0;
  }

  .badge-description {
    color: #a0aec0;
  }

  .cancel-button {
    background-color: #4a5568;
    color: #e2e8f0;
  }

  .cancel-button:hover {
    background-color: #2d3748;
  }

  .no-data-message {
    background-color: #2d3748;
    color: #a0aec0;
  }
}

/* Responsive Adjustments */
@media (max-width: 640px) {
  .metrics-grid,
  .segments-grid,
  .badges-grid {
    grid-template-columns: 1fr;
  }

  .action-buttons {
    flex-direction: column;
  }

  .apply-button,
  .cancel-button {
    width: 100%;
  }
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
</style>
