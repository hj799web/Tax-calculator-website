<template>
  <div class="overview">
    <header class="kpi-header">
      <div class="kpi">
        <span class="label">{{ t('simulator.overview.labels.totalRevenue') }}</span>
        <strong>{{ fmtB(budget.totalRevenue) }}</strong>
      </div>
      <div class="kpi">
        <span class="label">{{ t('simulator.overview.labels.totalSpending') }}</span>
        <strong>{{ fmtB(budget.totalSpending) }}</strong>
      </div>
      <div class="kpi">
        <span class="label">{{ t('simulator.overview.labels.debtServicing') }}</span>
        <strong>{{ fmtB(budget.debtServicing) }}</strong>
      </div>
      <div class="kpi">
        <span class="label">{{ t('simulator.overview.labels.surplusDeficit') }}</span>
        <strong :class="{ neg: deficit > 0, pos: deficit <= 0 }">{{ fmtB(deficit) }}</strong>
      </div>
      <div class="kpi">
        <span class="label">{{ t('simulator.overview.labels.closingDebt', 'Closing accumulated deficit') }}</span>
        <strong>${{ Number(budget.currentDebt || 0).toFixed(1) }}B</strong>
      </div>
    </header>

    <section class="mini-projections">
      <p class="kind">
        {{ t('simulator.referenceProjection.historicalTitle', 'Historical actual') }}
      </p>
      <p>
        {{ budget.formattedFiscalYear }}
        ·
        {{ t('simulator.referenceProjection.publishedRatio', 'Published debt-to-GDP') }}
        {{ publishedRatio }}
      </p>
      <p class="kind">
        {{ t('simulator.referenceProjection.forecastTitle', 'Published forecast') }}
      </p>
      <p>
        2026-27 {{ formatBalance(publishedFirst.signedBalance) }}
        ·
        2030-31 {{ t('simulator.referenceProjection.debt', 'Closing debt') }}
        {{ formatAmount(publishedLast.closingFederalDebt) }}
        ·
        {{ publishedLast.publishedDebtToGdpPercent.toFixed(1) }}%
      </p>
      <p
        v-if="planStore.hasEdits"
        class="kind"
      >
        {{ t('simulator.referenceProjection.planTitle', 'Illustrative plan') }}
      </p>
      <p v-if="planStore.hasEdits">
        2026-27 {{ formatBalance(planFirst.signedBalance) }}
        ·
        2030-31 {{ t('simulator.referenceProjection.debt', 'Closing debt') }}
        {{ formatAmount(planLast.closingFederalDebt) }}
        ·
        {{ planLast.debtToGdpPercent.toFixed(1) }}%
      </p>
    </section>
  </div>
</template>

<script setup>
import { computed, onMounted } from 'vue';
import { useI18n } from '@/i18n';
import { useBudgetSimulatorStore } from '@/domains/budget/store/budgetSimulator';
import { useProjectionPlanStore } from '@/domains/budget/store/projectionPlan.js';

const budget = useBudgetSimulatorStore();
const planStore = useProjectionPlanStore();
const { t } = useI18n();
onMounted(() => planStore.initialize());

const deficit = computed(() => Number(budget.totalSpending || 0) - Number(budget.totalRevenue || 0));
const publishedFirst = computed(() => planStore.publishedYears[0]);
const publishedLast = computed(() => planStore.publishedYears[4]);
const planFirst = computed(() => planStore.years[0]);
const planLast = computed(() => planStore.years[4]);
const publishedRatio = computed(() => {
  const ratio = budget.publishedDebtToGdpRatio;
  return Number.isFinite(ratio) ? `${Number(ratio).toFixed(1)}%` : t('simulator.portfolioExplorer.unavailable', 'Unavailable');
});

function fmtB(n) { return `$${Number(n || 0).toFixed(1)}B`; }
function formatAmount(value) { return `$${Number(value).toFixed(1)}B`; }
function formatBalance(value) {
  const amount = Number(value);
  const label = amount >= 0
    ? t('simulator.referenceProjection.surplus', 'Surplus')
    : t('simulator.referenceProjection.deficit', 'Deficit');
  return `${label} $${Math.abs(amount).toFixed(1)}B`;
}
</script>

<style scoped>
.overview { display: grid; gap: 14px; }
.kpi-header { display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 10px; }
.kpi { background: #fff; border: 1px solid #e5e7eb; border-radius: 12px; padding: 12px; box-shadow: 0 1px 4px rgba(0,0,0,0.04); }
.kpi .label { display: block; font-size: .8rem; color: #6b7280; margin-bottom: 4px; }
.kpi strong { font-size: 1.05rem; color: #111827; }
.neg { color: #b91c1c; }
.pos { color: #047857; }
.mini-projections { border: 1px solid #e5e7eb; border-radius: 12px; padding: 12px; background: #fff; display: grid; gap: 6px; }
.mini-projections p { margin: 0; }
.kind { font-size: .8rem; color: #6b7280; }
</style>
