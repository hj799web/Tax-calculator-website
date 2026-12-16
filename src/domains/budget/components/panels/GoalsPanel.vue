<template>
  <div class="panel-container">
    <GoalTracker
      :current-revenue="budgetStore.totalRevenue"
      :current-spending="budgetStore.totalSpending"
      :initial-goals="budgetStore.budgetGoals"
      @update:goals="emit('update:goals', $event)"
      @goal-status-changed="emit('goalStatusChanged', $event)"
      @auto-balance-toggled="emit('autoBalanceToggled', $event)"
    />
  </div>
</template>

<script setup>
import GoalTracker from '@/domains/budget/components/GoalTracker.vue';
import { useBudgetSimulatorStore } from '@/domains/budget/store/budgetSimulator';

const budgetStore = useBudgetSimulatorStore();
const emit = defineEmits(['update:goals', 'goalStatusChanged', 'autoBalanceToggled']);
</script>

<style scoped>
.panel-container { padding: 12px; background: #fff; border: 1px solid #e5e7eb; border-radius: 12px; }
</style>

