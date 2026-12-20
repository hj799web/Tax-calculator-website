<template>
  <div class="panel-container">
    <GoalTracker
      :current-revenue="budgetStore.totalRevenue"
      :current-spending="budgetStore.totalSpending"
      :initial-goals="goals"
      @update:goals="syncGoals"
      @auto-balance-toggled="toggleAutoBalance"
    />
  </div>
</template>

<script setup>
import { computed } from 'vue';
import GoalTracker from '@/domains/budget/components/GoalTracker.vue';
import { useBudgetSimulatorStore } from '@/domains/budget/store/budgetSimulator';

const budgetStore = useBudgetSimulatorStore();

const finiteOrNull = (value) => (typeof value === 'number' && Number.isFinite(value) ? value : null);

const goals = computed(() => ({
  enabled: !!budgetStore.budgetGoals.enabled,
  targetRevenue: finiteOrNull(budgetStore.budgetGoals.targetRevenue ?? budgetStore.budgetGoals.revenueTarget),
  targetDeficit: finiteOrNull(budgetStore.budgetGoals.targetDeficit ?? budgetStore.budgetGoals.deficitTarget),
}));

function syncGoals(next) {
  budgetStore.updateBudgetGoals({
    enabled: !!next?.enabled,
    targetRevenue: finiteOrNull(next?.targetRevenue),
    revenueTarget: finiteOrNull(next?.targetRevenue),
    targetDeficit: finiteOrNull(next?.targetDeficit),
    deficitTarget: finiteOrNull(next?.targetDeficit),
  });
  budgetStore.syncToLocalStorage();
}

function toggleAutoBalance(active) {
  budgetStore.toggleAutoBalance(!!active);
}
</script>

<style scoped>
.panel-container { padding: 12px; background: #fff; border: 1px solid #e5e7eb; border-radius: 12px; }
</style>
