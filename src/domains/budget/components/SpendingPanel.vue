<template>
  <div class="spending-panel">
    <SpendingControls
      :main-categories="mainCategories"
      :other-categories-groups="otherCategoriesGroups"
      :sorted-gov-ops-children="[]"
      :spending-factors="spendingFactors"
      :auto-balance-active="budget.autoBalanceActive"
      :expanded-groups="expandedGroups"
      :total-main-categories="budget.mainCategoriesSpending"
      :total-other-categories="budget.otherCategoriesTotal"
      :total-gov-ops="0"
      :total-spending="budget.totalSpending"
      :tax-expenditures="{}"
      :total-tax-expenditures="0"
      :tax-expenditure-revenue-impact="0"
      :get-group-children="getGroupChildren"
      @update-spending-factor="onUpdateSpendingFactor"
      @update-group-spending-factor="onUpdateGroupSpendingFactor"
      @toggle-group-expansion="budget.toggleGroupExpansion"
    />
  </div>
</template>

<script setup>
import { computed } from 'vue';
import { useBudgetSimulatorStore } from '@/domains/budget/store/budgetSimulator';
import SpendingControls from '@/domains/budget/components/BudgetSpendingControls.vue';
import { spendingLeafAmount } from '@/domains/budget/data/fiscalModel.js';

const budget = useBudgetSimulatorStore();

const expandedGroups = computed(() => ({
  ...budget.expandedGroups,
  mainCategories: true,
  otherCategories: true,
}));

const mainCategories = computed(() => Object.values(
  budget.spendingCategories.majorTransfersToPersons?.children || {}
));

const otherCategoriesGroups = computed(() => {
  return ['majorTransfersToGovernments', 'otherTransferPaymentsGroup', 'directProgramExpensesGroup']
    .map(id => budget.spendingCategories[id])
    .filter(group => group?.isGroup)
    .map(group => ({
      id: group.id,
      name: group.name,
      description: group.description,
      baseAmount: Object.values(group.children || {}).reduce((total, child) => total + (Number(child.baseAmount) || 0), 0),
      currentAmount: Object.values(group.children || {}).reduce((total, child) => total + spendingLeafAmount(child), 0),
    }));
});

const spendingFactors = computed(() => {
  const map = {};
  for (const category of Object.values(budget.spendingCategories)) {
    const items = category?.isGroup ? Object.values(category.children || {}) : [category];
    for (const item of items) map[item.id] = (item.adjustmentFactor ?? 1) * 100;
  }
  return map;
});

function getGroupChildren(groupId) {
  const group = budget.spendingCategories[groupId];
  if (!group?.children) return [];
  return Object.values(group.children);
}

function onUpdateSpendingFactor(id, percent) {
  const factor = Number(percent) / 100;
  if (!Number.isFinite(factor)) return;
  budget.updateSpendingFactor(id, factor);
}

function onUpdateGroupSpendingFactor(groupId, percent) {
  const factor = Number(percent) / 100;
  if (!Number.isFinite(factor)) return;
  budget.updateGroupSpendingFactor(groupId, factor);
}
</script>
