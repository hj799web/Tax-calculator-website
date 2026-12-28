<template>
  <div class="goal-tracker bg-white rounded-lg shadow-md p-4">
    <div class="flex items-center justify-between mb-4">
      <h3 class="text-lg font-semibold text-gray-800">
        {{ i18nText('simulator.goals.title', 'Budget Goals') }}
      </h3>
      <div class="flex items-center">
        <input 
          id="enable-goals" 
          v-model="localGoals.enabled" 
          type="checkbox"
          class="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded fi-check-input"
          @change="updateGoals"
        >
        <label
          for="enable-goals"
          class="ml-2 block text-sm text-gray-700"
        >
          {{ i18nText('simulator.goals.enableGoals', 'Enable Budget Goals') }}
        </label>
      </div>
    </div>
    
    <div
      v-if="localGoals.enabled"
      class="space-y-4"
    >
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <!-- Target Revenue Input -->
        <div class="space-y-1">
          <label
            for="target-revenue"
            class="block text-sm font-medium text-gray-700"
          >
            {{ i18nText('simulator.goals.targetRevenue', 'Target Revenue ($B)') }}
          </label>
          <div class="mt-1 relative rounded-md shadow-sm">
            <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <span class="text-gray-500 sm:text-sm">$</span>
            </div>
            <input 
              id="target-revenue" 
              v-model.number="localGoals.targetRevenue" 
              type="number"
              class="focus:ring-blue-500 focus:border-blue-500 block w-full pl-7 pr-12 sm:text-sm border-gray-300 rounded-md fi-input fi-input-numeric"
              placeholder="0.0"
              min="0"
              step="0.1"
              :disabled="autoBalanceEnabled"
              @change="updateGoals"
            >
            <div class="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
              <span class="text-gray-500 sm:text-sm">B</span>
            </div>
          </div>
        </div>
        
        <!-- Target Deficit/Surplus Input -->
        <div class="space-y-1">
          <label
            for="target-deficit"
            class="block text-sm font-medium text-gray-700"
          >
            {{ localGoals.targetDeficit !== null && localGoals.targetDeficit >= 0 
              ? t('simulator.goals.targetDeficit', { type: i18nText('simulator.goals.deficit', 'Deficit') })
              : t('simulator.goals.targetSurplus', { type: i18nText('simulator.goals.surplus', 'Surplus') })
            }}
          </label>
          <div class="mt-1 relative rounded-md shadow-sm">
            <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <span class="text-gray-500 sm:text-sm">$</span>
            </div>
            <input 
              id="target-deficit" 
              v-model.number="localGoals.targetDeficit" 
              type="number"
              class="focus:ring-blue-500 focus:border-blue-500 block w-full pl-7 pr-12 sm:text-sm border-gray-300 rounded-md fi-input fi-input-numeric"
              placeholder="0.0"
              step="0.1"
              :disabled="autoBalanceEnabled"
              @change="updateGoals"
            >
            <div class="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
              <span class="text-gray-500 sm:text-sm">B</span>
            </div>
          </div>
          <div class="text-xs text-gray-500 mt-1">
            {{ i18nText('simulator.goals.positiveDeficitNegativeSurplus', 'Positive = Deficit, Negative = Surplus') }}
          </div>
        </div>
      </div>
      
      <!-- Auto-balance option -->
      <div class="mt-4 flex items-center">
        <input 
          id="auto-balance" 
          v-model="autoBalanceEnabled" 
          type="checkbox"
          class="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded fi-check-input"
          @change="handleAutoBalanceChange"
        >
        <label
          for="auto-balance"
          class="ml-2 block text-sm text-gray-700"
        >
          {{ i18nText('simulator.goals.autoBalance', 'Auto-balance budget to match goal') }}
        </label>
      </div>

      
      <!-- Auto-balance message -->
      <div
        v-if="autoBalanceEnabled && autoBalanceMessage"
        class="mt-2 p-2 bg-blue-50 text-blue-700 rounded-md text-sm"
      >
        {{ autoBalanceMessage }}
      </div>
      
      <!-- Feedback Section -->
      <div class="mt-4 border-t border-gray-200 pt-4">
        <h4 class="text-sm font-medium text-gray-700 mb-3">
          {{ i18nText('simulator.goals.goalStatus', 'Goal Status:') }}
        </h4>
        
        <!-- Revenue Goal Status -->
        <div
          v-if="localGoals.targetRevenue !== null"
          class="mb-3"
        >
          <div class="flex items-center mb-1">
            <span class="text-sm font-medium text-gray-600 mr-2">{{ i18nText('simulator.goals.revenueGoal', 'Revenue Goal:') }}</span>
            <span class="text-xl mr-1">{{ revenueStatusIcon }}</span>
            <span
              :class="revenueStatusClass"
              class="text-sm font-medium"
            >
              {{ revenueStatusText }}
            </span>
          </div>
          <div class="text-xs text-gray-600">
            {{ revenueGapMessage }}
          </div>
          <div class="mt-2 w-full bg-gray-200 rounded-full h-2">
            <div
              class="h-2 rounded-full" 
              :style="{ width: `${revenueProgress}%`, backgroundColor: revenueStatusColor }"
            />
          </div>
        </div>
        
        <!-- Deficit Goal Status -->
        <div
          v-if="localGoals.targetDeficit !== null"
          class="mb-3"
        >
          <div class="flex items-center mb-1">
            <span class="text-sm font-medium text-gray-600 mr-2">
              {{ localGoals.targetDeficit >= 0 
                ? i18nText('simulator.goals.deficitGoal', 'Deficit Goal:')
                : i18nText('simulator.goals.surplusGoal', 'Surplus Goal:')
              }}
            </span>
            <span class="text-xl mr-1">{{ deficitStatusIcon }}</span>
            <span
              :class="deficitStatusClass"
              class="text-sm font-medium"
            >
              {{ deficitStatusText }}
            </span>
          </div>
          <div class="text-xs text-gray-600">
            {{ deficitGapMessage }}
          </div>
          <div
            v-if="localGoals.targetDeficit !== 0"
            class="mt-2 w-full bg-gray-200 rounded-full h-2"
          >
            <div
              class="h-2 rounded-full" 
              :style="{ width: `${Math.min(100, Math.abs((currentDeficit / (Math.abs(localGoals.targetDeficit) || 1)) * 100))}%`, backgroundColor: deficitStatusColor }"
            />
          </div>
        </div>
      </div>
    </div>
    
    <div
      v-else
      class="text-center text-gray-500 italic py-2"
    >
      {{ i18nText('simulator.goals.messages.enableGoalsToTrack', 'Enable budget goals to track your progress') }}
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { useBudgetSimulatorStore, GOAL_ACHIEVEMENT_TOLERANCE } from '../store/budgetSimulator';
import { useI18n } from '@/i18n';

// Props
const props = defineProps({
  currentRevenue: {
    type: Number,
    default: undefined
  },
  currentSpending: {
    type: Number,
    default: undefined
  },
  initialGoals: {
    type: Object,
    default: () => ({
      enabled: false,
      targetRevenue: null,
      targetDeficit: null
    })
  }
});

// Emits
const emit = defineEmits(['update:goals', 'goalStatusChanged', 'autoBalanceToggled']);

// Router for URL params
const router = useRouter();
const route = useRoute();

// i18n setup
const { t } = useI18n();
const i18nText = (key, fallback = '') => {
  const value = t(key);
  return value === key ? fallback : value;
};

// Local state
const finiteOrNull = (value) => (typeof value === 'number' && Number.isFinite(value) ? value : null);
const hasGoal = (value) => finiteOrNull(value) !== null;
const near = (actual, target, tolerance = GOAL_ACHIEVEMENT_TOLERANCE) => Math.abs(actual - target) <= tolerance;

function goalsFrom(source = {}) {
  return {
    enabled: !!source.enabled,
    targetRevenue: finiteOrNull(source.targetRevenue ?? source.revenueTarget),
    targetDeficit: finiteOrNull(source.targetDeficit ?? source.deficitTarget),
  };
}

const localGoals = ref(goalsFrom(props.initialGoals));

// Auto-balance feature
const budgetStore = useBudgetSimulatorStore();

const autoBalanceEnabled = ref(budgetStore.autoBalanceActive ?? false);
const autoBalanceMessage = ref('');

watch(
  () => budgetStore.autoBalanceActive,
  (isActive) => {
    if (autoBalanceEnabled.value !== isActive) {
      autoBalanceEnabled.value = isActive;
    }
    if (!isActive) {
      autoBalanceMessage.value = '';
    }
  }
);

// Computed properties
const currentRevenue = computed(() => (
  Number.isFinite(props.currentRevenue) ? props.currentRevenue : budgetStore.totalRevenue
));
const currentSpending = computed(() => (
  Number.isFinite(props.currentSpending) ? props.currentSpending : budgetStore.totalSpending
));

const currentDeficit = computed(() => currentSpending.value - currentRevenue.value);

const revenueProgress = computed(() => {
  if (!hasGoal(localGoals.value.targetRevenue) || localGoals.value.targetRevenue === 0) {
    return currentRevenue.value > 0 ? 100 : 0;
  }
  return Math.min(100, Math.max(0, (currentRevenue.value / localGoals.value.targetRevenue) * 100));
});

const revenueMet = computed(() => (
  hasGoal(localGoals.value.targetRevenue) && near(currentRevenue.value, localGoals.value.targetRevenue)
));

const revenueStatusIcon = computed(() => (revenueMet.value ? '✅' : '❌'));
const revenueStatusClass = computed(() => (revenueMet.value ? 'text-green-600' : 'text-red-600'));
const revenueStatusColor = computed(() => (revenueMet.value ? '#10B981' : '#EF4444'));

const revenueStatusText = computed(() => {
  if (!hasGoal(localGoals.value.targetRevenue)) return '';
  if (near(currentRevenue.value, localGoals.value.targetRevenue)) {
    return i18nText('simulator.goals.status.onTarget', 'On Target');
  }
  return currentRevenue.value < localGoals.value.targetRevenue
    ? i18nText('simulator.goals.status.underTarget', 'Under Target')
    : i18nText('simulator.goals.status.overTarget', 'Over Target');
});

const revenueGapMessage = computed(() => {
  if (!hasGoal(localGoals.value.targetRevenue)) return '';

  const gap = currentRevenue.value - localGoals.value.targetRevenue;
  const percentGap = localGoals.value.targetRevenue === 0
    ? 0
    : (gap / localGoals.value.targetRevenue) * 100;

  if (near(currentRevenue.value, localGoals.value.targetRevenue)) {
    return i18nText('simulator.goals.messages.revenueOnTarget', 'Your revenue is right on target!');
  } else if (gap > 0) {
    return t('simulator.goals.messages.revenueOverTarget', {
      amount: gap.toFixed(1),
      percent: percentGap.toFixed(1)
    });
  } else {
    return t('simulator.goals.messages.revenueUnderTarget', {
      amount: Math.abs(gap).toFixed(1),
      percent: Math.abs(percentGap).toFixed(1)
    });
  }
});

// Deficit/Surplus goal status
const deficitMet = computed(() => (
  hasGoal(localGoals.value.targetDeficit) && near(currentDeficit.value, localGoals.value.targetDeficit)
));

const deficitSignsMatch = computed(() => {
  if (!hasGoal(localGoals.value.targetDeficit) || near(currentDeficit.value, 0) || localGoals.value.targetDeficit === 0) {
    return true;
  }
  return Math.sign(currentDeficit.value) === Math.sign(localGoals.value.targetDeficit);
});

const deficitStatusIcon = computed(() => (deficitMet.value ? '✅' : '❌'));
const deficitStatusClass = computed(() => (deficitMet.value ? 'text-green-600' : 'text-red-600'));
const deficitStatusColor = computed(() => (deficitMet.value ? '#10B981' : '#EF4444'));

const deficitStatusText = computed(() => {
  if (!hasGoal(localGoals.value.targetDeficit)) return '';
  if (deficitMet.value) {
    return i18nText('simulator.goals.status.onTarget', 'On Target');
  }
  if (!deficitSignsMatch.value) {
    return localGoals.value.targetDeficit >= 0
      ? i18nText('simulator.goals.status.surplusInsteadOfDeficit', 'You have a surplus instead of a deficit')
      : i18nText('simulator.goals.status.deficitInsteadOfSurplus', 'You have a deficit instead of a surplus');
  }
  if (localGoals.value.targetDeficit >= 0) {
    return currentDeficit.value > localGoals.value.targetDeficit
      ? i18nText('simulator.goals.status.deficitTooLarge', 'Deficit is too large')
      : i18nText('simulator.goals.status.deficitTooSmall', 'Deficit is too small');
  }
  return currentDeficit.value < localGoals.value.targetDeficit
    ? i18nText('simulator.goals.status.surplusTooLarge', 'Surplus is too large')
    : i18nText('simulator.goals.status.surplusTooSmall', 'Surplus is too small');
});

const deficitGapMessage = computed(() => {
  if (!hasGoal(localGoals.value.targetDeficit)) return '';

  const gap = currentDeficit.value - localGoals.value.targetDeficit;
  if (near(currentDeficit.value, localGoals.value.targetDeficit)) {
    return i18nText('simulator.goals.messages.budgetOnTarget', 'Your budget is right on target!');
  }
  if (gap > 0) {
    return localGoals.value.targetDeficit >= 0
      ? t('simulator.goals.messages.deficitHigher', { amount: gap.toFixed(1) })
      : t('simulator.goals.messages.surplusLower', { amount: Math.abs(gap).toFixed(1) });
  }
  return localGoals.value.targetDeficit >= 0
    ? t('simulator.goals.messages.deficitLower', { amount: Math.abs(gap).toFixed(1) })
    : t('simulator.goals.messages.surplusHigher', { amount: Math.abs(gap).toFixed(1) });
});

// Methods
function normalizeGoalValue(value) {
  return finiteOrNull(value);
}

function syncGoalsToStore() {
  const normalizedRevenue = normalizeGoalValue(localGoals.value.targetRevenue);
  const normalizedDeficit = normalizeGoalValue(localGoals.value.targetDeficit);

  budgetStore.budgetGoals = {
    ...budgetStore.budgetGoals,
    enabled: !!localGoals.value.enabled,
    targetRevenue: normalizedRevenue,
    revenueTarget: normalizedRevenue,
    targetDeficit: normalizedDeficit,
    deficitTarget: normalizedDeficit
  };
}

function updateGoals() {
  syncGoalsToStore();

  emit('update:goals', { ...localGoals.value });

  if (!localGoals.value.enabled && autoBalanceEnabled.value) {
    autoBalanceEnabled.value = false;
    autoBalanceMessage.value = '';
    emit('autoBalanceToggled', false);
  }

  if (localGoals.value.enabled) {
    updateUrlParams();
  } else {
    clearUrlParams();
  }

  emit('goalStatusChanged', {
    revenue: {
      status: revenueStatusClass.value,
      icon: revenueStatusIcon.value,
      text: revenueStatusText.value,
      message: revenueGapMessage.value
    },
    deficit: {
      status: deficitStatusClass.value,
      icon: deficitStatusIcon.value,
      text: deficitStatusText.value,
      message: deficitGapMessage.value
    }
  });
}

function handleAutoBalanceChange() {
  const shouldEnable = autoBalanceEnabled.value;

  if (shouldEnable && !localGoals.value.enabled) {
    localGoals.value.enabled = true;
  }

  syncGoalsToStore();

  const normalizedRevenue = budgetStore.budgetGoals.targetRevenue;
  const normalizedDeficit = budgetStore.budgetGoals.targetDeficit;

  const hasRevenueGoal = hasGoal(normalizedRevenue);
  const hasDeficitGoal = hasGoal(normalizedDeficit);

  if (shouldEnable) {
    if (!hasRevenueGoal && !hasDeficitGoal) {
      autoBalanceMessage.value = i18nText('simulator.goals.messages.setGoalFirst', 'Please set either a revenue goal or a deficit/surplus goal to auto-balance the budget.');
      autoBalanceEnabled.value = false;
      emit('autoBalanceToggled', false);
      return;
    }

    if (hasRevenueGoal) {
      const amount = normalizedRevenue.toFixed(1);
      autoBalanceMessage.value = t('simulator.goals.messages.autoBalanceRevenue', { amount });
    } else {
      const isDeficit = normalizedDeficit >= 0;
      const amount = Math.abs(normalizedDeficit).toFixed(1);
      autoBalanceMessage.value = isDeficit
        ? t('simulator.goals.messages.autoBalanceDeficit', { amount })
        : t('simulator.goals.messages.autoBalanceSurplus', { amount });
    }

    emit('autoBalanceToggled', true);
    // Read store totals after Auto-Balance. Props can still hold the pre-balance figures
    // until the parent re-renders.
    const actualRevenue = budgetStore.totalRevenue;
    const actualDeficit = budgetStore.totalSpending - actualRevenue;
    const revenueMissed = hasRevenueGoal && Math.abs(actualRevenue - normalizedRevenue) > GOAL_ACHIEVEMENT_TOLERANCE;
    const deficitMissed = hasDeficitGoal && Math.abs(actualDeficit - normalizedDeficit) > GOAL_ACHIEVEMENT_TOLERANCE;
    if (revenueMissed || deficitMissed) {
      autoBalanceMessage.value = i18nText(
        'simulator.goals.messages.autoBalanceIncomplete',
        'Auto-balance could not meet the goal with the current adjustment limits.'
      );
    }
    return;
  }

  autoBalanceMessage.value = '';
  emit('autoBalanceToggled', false);
}


function updateUrlParams() {
  if (!localGoals.value.enabled) return;
  
  const query = { ...route.query };
  
  if (localGoals.value.targetRevenue !== null) {
    query.revenueGoal = localGoals.value.targetRevenue.toString();
  } else {
    delete query.revenueGoal;
  }
  
  if (localGoals.value.targetDeficit !== null) {
    query.deficitGoal = localGoals.value.targetDeficit.toString();
  } else {
    delete query.deficitGoal;
  }
  
  router.replace({ query });
}

function clearUrlParams() {
  const query = { ...route.query };
  delete query.revenueGoal;
  delete query.deficitGoal;
  router.replace({ query });
}

function loadFromUrlParams() {
  const { revenueGoal, deficitGoal } = route.query;
  
  if (revenueGoal !== undefined || deficitGoal !== undefined) {
    const updatedGoals = { ...localGoals.value, enabled: true };

    if (revenueGoal !== undefined) {
      updatedGoals.targetRevenue = finiteOrNull(parseFloat(revenueGoal));
    }

    if (deficitGoal !== undefined) {
      updatedGoals.targetDeficit = finiteOrNull(parseFloat(deficitGoal));
    }
    
    localGoals.value = updatedGoals;
    updateGoals();
  }
}

// Watchers
watch(() => props.initialGoals, (newGoals) => {
  if (newGoals) {
    localGoals.value = goalsFrom(newGoals);
  }
}, { deep: true });

watch(() => route.query, (newQuery) => {
  if (newQuery.revenueGoal !== undefined || newQuery.deficitGoal !== undefined) {
    loadFromUrlParams();
  }
}, { deep: true });

// Initialize from URL params on mount
onMounted(() => {
  loadFromUrlParams();
});
</script>

<style scoped>
.goal-tracker {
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

.goal-tracker:hover {
  transform: translateY(-5px) translateZ(0);
  box-shadow: 
    0 15px 30px rgba(0, 0, 0, 0.25),
    0 10px 10px rgba(0, 0, 0, 0.22);
}

.goal-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 1rem;
  background: white;
  border-radius: 0.75rem;
  box-shadow: 
    0 4px 6px rgba(0, 0, 0, 0.1),
    0 2px 4px rgba(0, 0, 0, 0.06);
  transform: translateZ(0);
  transition: all 0.3s ease;
  will-change: transform, box-shadow;
}

.goal-item:hover {
  transform: translateY(-2px) translateZ(0);
  box-shadow: 
    0 6px 8px rgba(0, 0, 0, 0.12),
    0 3px 6px rgba(0, 0, 0, 0.1);
}

.goal-info {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.goal-icon {
  width: 2.5rem;
  height: 2.5rem;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #f7fafc;
  border-radius: 0.5rem;
  color: #4299e1;
  font-size: 1.5rem;
}

.goal-details {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.goal-title {
  font-size: 1.125rem;
  font-weight: 600;
  color: #2d3748;
}

.goal-description {
  font-size: 0.875rem;
  color: #4a5568;
}

.goal-progress {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.progress-bar {
  width: 200px;
  height: 0.5rem;
  background: #e2e8f0;
  border-radius: 0.25rem;
  overflow: hidden;
}

.progress-fill {
  height: 100%;
  background: #4299e1;
  border-radius: 0.25rem;
  transition: width 0.3s ease;
  will-change: width;
}

.progress-value {
  font-size: 0.875rem;
  font-weight: 600;
  color: #2d3748;
  min-width: 3rem;
  text-align: right;
}

.goal-status {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.5rem 1rem;
  background: #f7fafc;
  border-radius: 0.5rem;
  font-size: 0.875rem;
  font-weight: 500;
}

.status-achieved {
  color: #38a169;
  background: #f0fff4;
}

.status-in-progress {
  color: #3182ce;
  background: #ebf8ff;
}

.status-not-started {
  color: #718096;
  background: #f7fafc;
}

/* Responsive Design */
@container (max-width: 768px) {
  .goal-tracker {
    padding: 1rem;
  }
  
  .goal-item {
    padding: 0.75rem;
  }
  
  .goal-title {
    font-size: 1rem;
  }
  
  .progress-bar {
    width: 150px;
  }
}

@container (max-width: 480px) {
  .goal-tracker {
    padding: 0.75rem;
  }
  
  .goal-item {
    flex-direction: column;
    align-items: flex-start;
    gap: 1rem;
  }
  
  .goal-info {
    width: 100%;
  }
  
  .goal-progress {
    width: 100%;
    justify-content: space-between;
  }
  
  .progress-bar {
    width: 100%;
    flex: 1;
  }
}

/* Touch Device Optimizations */
@media (hover: none) {
  .goal-tracker:hover,
  .goal-item:hover {
    transform: none;
  }
  
  .goal-tracker:active,
  .goal-item:active {
    transform: translateY(-2px) translateZ(0);
  }
}

/* Reduced Motion */
@media (prefers-reduced-motion: reduce) {
  .goal-tracker,
  .goal-item,
  .progress-fill {
    transition: none;
    transform: none !important;
  }
}

/* High Contrast Mode */
@media (forced-colors: active) {
  .goal-tracker,
  .goal-item {
    border: 2px solid CanvasText;
  }
  
  .goal-icon,
  .goal-status {
    border: 2px solid CanvasText;
  }
}

/* Print Styles */
@media print {
  .goal-tracker {
    box-shadow: none;
    border: 1px solid #000;
  }
  
  .goal-item {
    break-inside: avoid;
    box-shadow: none;
    border: 1px solid #000;
  }
  
  .goal-icon,
  .goal-status {
    border: 1px solid #000;
  }
}

input[type="number"]::-webkit-inner-spin-button,
input[type="number"]::-webkit-outer-spin-button {
  -webkit-appearance: none;
  margin: 0;
}
input[type="number"] {
  -moz-appearance: textfield;
  appearance: textfield;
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
